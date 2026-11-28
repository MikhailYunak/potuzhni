import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import express from 'express';
import { createSignalsRouter } from '../src/routes/signals.js';
import {
  type SignalJob,
  SignalJobs,
  workspaceRoot,
} from '../src/signals/service.js';

async function finished(jobs: SignalJobs, id: string): Promise<SignalJob> {
  for (let i = 0; i < 200; i++) {
    const job = jobs.get(id);
    if (job && job.status !== 'running') return job;
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
  throw new Error('Run did not finish');
}

test('HTTP offline demo runs the actual CLI and persists dated evidence across restart', async () => {
  const folder = mkdtempSync(join(tmpdir(), 'signals-api-'));
  const jobs = new SignalJobs(workspaceRoot(), undefined, folder);
  const app = express();
  app.use(express.json());
  app.use('/api/signals', createSignalsRouter(jobs));
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  assert.ok(address && typeof address !== 'string');
  const base = `http://127.0.0.1:${address.port}/api/signals`;
  try {
    const started = await fetch(`${base}/runs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'demo' }),
    });
    assert.equal(started.status, 202);
    const { id } = (await started.json()) as SignalJob;
    const done = await finished(jobs, id);
    assert.equal(done.status, 'complete');
    assert.equal(done.report?.demo, true);
    assert.equal(done.report?.findings.length, 4);
    assert.deepEqual(
      done.report?.findings
        .filter((f) => f.leadDays !== null)
        .map((f) => f.leadDays)
        .sort(),
      [120, 599, 599],
    );
    const detail = (await (
      await fetch(`${base}/runs/${id}`)
    ).json()) as SignalJob;
    assert.ok(detail.report?.findings[0].url);
    assert.equal(detail.report?.findings[0].ruleVersion, '1');
    assert.deepEqual(detail.report?.findings[0].cpvCodes, ['39100000']);
    const history = (await (await fetch(`${base}/runs`)).json()) as SignalJob[];
    assert.equal(history[0].id, id);
    assert.equal(history[0].report, undefined);
    const reloaded = new SignalJobs(workspaceRoot(), undefined, folder);
    assert.equal(reloaded.get(id)?.report?.findings.length, 4);
    assert.equal((await fetch(`${base}/runs/missing`)).status, 404);
    for (const body of [
      { mode: 'search', queries: ['test'] },
      { mode: 'search', queries: [], allowPaid: true },
      { mode: 'demo', args: ['--env-file', 'private'] },
    ]) {
      assert.equal(
        (
          await fetch(`${base}/runs`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
          })
        ).status,
        400,
      );
    }
    assert.equal(
      (
        await fetch(`${base}/runs`, {
          method: 'POST',
          headers: {
            Origin: 'https://other.example',
            'Content-Type': 'application/json',
          },
          body: '{"mode":"demo"}',
        })
      ).status,
      403,
    );
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    rmSync(folder, { recursive: true, force: true });
  }
});

test('single active run, failed workers, and interrupted runs have explicit states', async () => {
  const folder = mkdtempSync(join(tmpdir(), 'signals-jobs-'));
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  try {
    const jobs = new SignalJobs(
      workspaceRoot(),
      async () => {
        await gate;
        throw new Error('private-key-in-worker-error');
      },
      folder,
    );
    const job = jobs.start({ mode: 'demo' });
    assert.ok(job);
    assert.equal(jobs.start({ mode: 'rules' }), null);
    release();
    const failed = await finished(jobs, job.id);
    assert.equal(failed.status, 'failed');
    assert.ok(!JSON.stringify(failed).includes('private-key'));
    const next = jobs.start({ mode: 'rules' });
    assert.ok(next);
    await finished(jobs, next.id);
    const interrupted = {
      ...failed,
      status: 'running',
      id: '00000000-0000-4000-8000-000000000000',
    };
    writeFileSync(
      join(folder, 'jobs', `${interrupted.id}.json`),
      JSON.stringify(interrupted),
    );
    const reloaded = new SignalJobs(workspaceRoot(), undefined, folder);
    assert.equal(reloaded.get(interrupted.id)?.status, 'failed');
    assert.equal(reloaded.get('../secret'), null);
  } finally {
    release();
    rmSync(folder, { recursive: true, force: true });
  }
});

test('partial search preserves evidence, keeps arguments literal, and hides full page text', async () => {
  const root = mkdtempSync(join(tmpdir(), 'signals-search-'));
  const runId = 'search-123456-abcd';
  const reportFolder = join(root, 'TS-script_buscar/data/search-tests', runId);
  mkdirSync(reportFolder, { recursive: true });
  writeFileSync(
    join(reportFolder, 'report.json'),
    JSON.stringify({
      run_id: runId,
      as_of: '2026-11-28',
      sources: [{ text: 'PRIVATE FULL PAGE' }],
      errors: [{ code: 'analysis_incomplete' }],
      findings: [
        {
          id: 'source-1',
          buyer: 'Test City',
          signal_quote: 'A new public school is planned.',
          source_publication_date: '2026-01-01',
          url: 'https://example.org/plan',
          quote_found_in_material: true,
          status: 'candidate_needs_review',
          tender_date: 'invented',
          lead_days: 999,
        },
      ],
    }),
  );
  try {
    const query = 'school "plan" & echo literal';
    const jobs = new SignalJobs(root, async (args) => {
      assert.equal(args.at(-1), query);
      return {
        code: 1,
        output: JSON.stringify({ run_id: runId, report_path: '../../ignored' }),
      };
    });
    const job = jobs.start({
      mode: 'search',
      engine: 'brave',
      queries: [query],
    });
    assert.ok(job);
    const done = await finished(jobs, job.id);
    assert.equal(done.status, 'partial');
    assert.equal(done.report?.findings[0].tenderDate, null);
    assert.equal(done.report?.findings[0].leadDays, null);
    assert.equal(done.report?.findings[0].quoteFound, true);
    assert.ok(!JSON.stringify(done).includes('PRIVATE FULL PAGE'));
    assert.deepEqual(done.report?.errors, ['analysis_incomplete']);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
