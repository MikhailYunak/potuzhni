import test from 'node:test';
import assert from 'node:assert/strict';
import {
  mkdtempSync,
  rmSync,
  readFileSync,
  readdirSync,
  existsSync,
  mkdirSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { DuckDBInstance } from '@duckdb/node-api';
import { Viran, writeJson } from '../src/service.ts';
import {
  normalize,
  readNotices,
  day,
  addDays,
  type Notice,
} from '../src/notices.ts';
import { convert, loadDataset, downloadDataset } from '../src/dataset.ts';
import { checkEvidence, checkReport } from '../src/evidence.ts';
import { exportObsidian } from '../src/obsidian.ts';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const fixture = (): Notice[] => readNotices(join(ROOT, 'examples/demo.json'));
function setup(t: test.TestContext) {
  const folder = mkdtempSync(join(tmpdir(), 'viran-ts-'));
  const app = new Viran(folder);
  t.after(() => {
    app.close();
    rmSync(folder, { recursive: true, force: true });
  });
  return { app, folder };
}

test('demo is separate; Rules v1 and weak incumbent give dated candidates', (t) => {
  const { app } = setup(t);
  app.ingest(fixture());
  assert.equal(app.report().cases.length, 0);
  const report = app.report(true);
  assert.equal(report.signals, 3);
  assert.equal(report.signals_with_candidates, 2);
  assert.equal(report.unmatched_signals, 1);
  assert.equal(report.rule_hits, 4);
  assert.equal(report.confirmed_pairs, 0);
  assert.deepEqual(
    report.cases
      .filter((c) => c.tender_date)
      .map((c) => c.lead_days)
      .sort(),
    [120, 599, 599],
  );
  assert.deepEqual(
    new Set(report.cases.map((c) => c.rule)),
    new Set(['contract_end', 'prior_information', 'weak_incumbent']),
  );
});

test('import is idempotent and atomic; changed versions cannot overwrite evidence', (t) => {
  const { app } = setup(t),
    rows = fixture();
  app.ingest(rows.slice(0, 1));
  assert.throws(() => app.ingest([rows[1], { ...rows[0], title: 'Changed' }]));
  assert.equal(app.notices(true).length, 1);
  assert.throws(() =>
    app.ingest([rows[1], { ...rows[2], published_at: '2026-02-30' }]),
  );
  assert.equal(app.notices(true).length, 1);
  app.ingest(rows);
  assert.deepEqual(app.ingest(rows), { new_notices: 0, duplicates: 5 });
});

test('review survives restart; replay omits future tenders and all reviews', (t) => {
  const { app, folder } = setup(t);
  app.ingest(fixture());
  const matched = app.report(true).cases.find((c) => c.tender_date)!;
  const unmatched = app.report(true).cases.find((c) => !c.tender_date)!;
  assert.throws(() => app.review(unmatched.id, 'confirmed', 'Checked', true));
  assert.throws(() => app.review(matched.id, 'confirmed', ' ', true));
  app.review(matched.id, 'confirmed', 'Synthetic review: same purchase.', true);
  const restarted = new Viran(folder);
  try {
    assert.equal(restarted.report(true).confirmed_pairs, 1);
  } finally {
    restarted.close();
  }
  const early = app.report(true, '2026-03-01');
  assert.equal(early.notices, 3);
  assert.equal(early.signals_with_candidates, 0);
  assert(
    early.cases.every(
      (c) => c.tender_date === null && c.lead_days === null && !c.review,
    ),
  );
  assert.equal(app.report(true, '2026-11-01').confirmed_pairs, 0);
});

test('wrong buyer, country, CPV, same-day tender and same procedure do not match renewal rules', (t) => {
  const { app } = setup(t),
    [signal, tender] = fixture();
  const changes = [
    { buyer_id: 'other' },
    { country: 'SE' },
    { cpv_codes: ['38000000'] },
    { published_at: signal.published_at },
    { tender_id: signal.tender_id },
  ];
  app.ingest([
    signal,
    ...changes.map((change, i) => ({
      ...tender,
      ...change,
      notice_ref: `wrong-${i}`,
    })),
  ]);
  assert(app.report(true).cases.every((c) => !c.tender_date));
});

test('contract end window includes its boundaries and excludes adjacent days', (t) => {
  const { app } = setup(t),
    [signal, tender] = fixture();
  app.ingest([
    signal,
    ...[-366, -365, 90, 91].map((offset) => ({
      ...tender,
      notice_ref: String(offset),
      published_at: addDays(signal.contract_end!, offset),
    })),
  ]);
  const dates = app
    .report(true)
    .cases.filter((c) => c.rule === 'contract_end')
    .map((c) => c.tender_date)
    .sort();
  assert.deepEqual(dates, [
    addDays(signal.contract_end!, -365),
    addDays(signal.contract_end!, 90),
  ]);
});

test('prior information needs a plan and the same source and procedure', (t) => {
  const { app } = setup(t),
    rows = fixture(),
    plan = rows[2],
    tender = rows[3];
  app.ingest([{ ...plan, prior_info_kind: 'unknown' }, tender]);
  assert.equal(app.report(true).signals, 0);
  app.ingest([
    { ...plan, notice_ref: 'direct', prior_info_kind: 'direct_award' },
  ]);
  assert.equal(app.report(true).signals, 0);
  app.ingest([
    { ...plan, notice_ref: 'planned', tender_id: 'other-procedure' },
  ]);
  assert.equal(app.report(true).signals_with_candidates, 0);
  app.ingest([
    { ...plan, notice_ref: 'planned-other-source', source: 'other' },
  ]);
  assert.equal(app.report(true).signals_with_candidates, 0);
});

test('weak incumbent requires one bid, known large value and exact currency; settings isolate reviews', (t) => {
  const { app } = setup(t),
    [award, tender] = fixture();
  const signal = { ...award, contract_end: null };
  app.ingest([signal, tender]);
  const report = app.report(true);
  assert.equal(report.cases.length, 1);
  assert.equal(report.cases[0].rule, 'weak_incumbent');
  assert.equal(
    app.report(true, undefined, { weakMinValue: 300000 }).signals,
    0,
  );
  assert.equal(app.report(true, undefined, { weakCurrency: 'USD' }).signals, 0);
  assert.equal(
    app.report(true, undefined, { weakMaxDays: 100 }).cases[0].status,
    'unmatched',
  );
  app.review(report.cases[0].id, 'confirmed', 'Synthetic review.', true);
  assert.equal(
    app.report(true, undefined, { weakMinValue: 200000 }).confirmed_pairs,
    0,
  );
  for (const change of [
    { value: null },
    { tenders_received: null },
    { tenders_received: 2 },
    { value: 0 },
    { currency: null },
  ]) {
    const other = new Viran(join(setup(t).folder, 'other'));
    try {
      other.ingest([{ ...signal, ...change }, tender]);
      assert.equal(other.report(true).signals, 0);
    } finally {
      other.close();
    }
  }
});

test('validation rejects invented dates, partial CPV, unknown counts and missing evidence', () => {
  for (const change of [
    { published_at: '2026-02-30' },
    { cpv_codes: ['391'] },
    { tenders_received: 1.2 },
    { tenders_received: true },
    { demo: 'false' },
    { end_date_evidence: '' },
    { url: 'https://user:pass@example.org/' },
    { value: Infinity },
  ]) {
    assert.throws(() => normalize({ ...fixture()[0], ...change }));
  }
  assert.throws(() => day('2026-13-01'));
  assert.equal(day('2026-01-01T23:00:00-03:00'), '2026-01-01');
});

const rawAward = () => ({
  tender_id: 'old',
  notice_ref: 'award',
  url: 'https://example.org/award',
  notice_type: 'award',
  published_at: '2025-01-10 10:00:00',
  source: 'ted',
  country: 'FI',
  title: 'Synthetic furniture award',
  buyer_name: 'Demo City',
  buyer_id: 'B1',
  cpv_codes: ['39100000-3'],
  value: 9000000,
  currency: 'EUR',
  lots: [
    {
      lot_ref: 'L1',
      cpv_codes: ['39100000'],
      contract_end: '2026-12-31',
      value: 250000,
    },
    {
      lot_ref: 'L2',
      cpv_codes: ['39100000'],
      contract_start: '2025-02-01',
      contract_duration_days: 30,
    },
  ],
  awards: [
    { lot_ref: 'L1', tenders_received: 1 },
    { lot_ref: 'L2', tenders_received: 4 },
  ],
  description: 'CONTACT MUST NOT BE COPIED',
  raw: 'RAW MUST NOT BE COPIED',
  contact_email: 'private@example.org',
});

test('dataset mapping keeps lot dates and bids; omits contacts and framework totals for lots', () => {
  const rows = convert(rawAward());
  assert.equal(rows.length, 2);
  assert.equal(rows[0].notice_ref, 'award#lot=L1');
  assert.equal(rows[0].contract_end, '2026-12-31');
  assert.equal(rows[0].tenders_received, 1);
  assert.equal(rows[0].value, 250000);
  assert.equal(rows[1].contract_end, '2025-03-03');
  assert.equal(rows[1].value, null);
  assert(!JSON.stringify(rows).includes('MUST NOT'));
  assert(!JSON.stringify(rows).includes('private@example.org'));
  const noStart = {
    ...rawAward(),
    lots: [
      { lot_ref: 'L1', cpv_codes: ['39100000'], contract_duration_days: 30 },
    ],
  };
  assert.equal(convert(noStart)[0].contract_end, null);
  const ambiguous = rawAward();
  ambiguous.awards.push({ lot_ref: 'L1', tenders_received: 2 });
  assert.equal(convert(ambiguous)[0].tenders_received, null);
  assert.equal(
    convert({
      ...rawAward(),
      awards: [{ lot_ref: 'L1', tenders_received: '1' }],
    })[0].tenders_received,
    1,
  );
  assert.equal(
    convert({
      ...rawAward(),
      lots: [
        {
          lot_ref: 'L1',
          cpv_codes: ['39100000'],
          contract_start: '2025-02-01',
          contract_duration_days: '30',
        },
      ],
    })[0].contract_end,
    '2025-03-03',
  );
  assert.throws(() => convert({ ...rawAward(), notice_ref: null }));
  assert.equal(
    convert({
      ...rawAward(),
      notice_type: 'prior_info',
      title: 'VEAT',
      lots: [],
    })[0].prior_info_kind,
    'direct_award',
  );
  assert.equal(
    convert({ ...rawAward(), notice_type: 'prior_info', lots: [] })[0]
      .prior_info_kind,
    'unknown',
  );
});

test('real Parquet read runs through DuckDB with nested structs and skip counts', async (t) => {
  const { app, folder } = setup(t);
  const instance = await DuckDBInstance.create(':memory:');
  const con = await instance.connect();
  const path = join(folder, 'notices.parquet');
  try {
    await con.run(`CREATE TABLE n AS SELECT 'old' tender_id, 'award' notice_ref, 'https://example.org/a' url,
      'award' notice_type, TIMESTAMP '2025-01-10 10:00:00' published_at, 'ted' source, 'FI' country,
      'Synthetic furniture award' title, 'Demo City' buyer_name, 'B1' buyer_id, ['39100000-3'] cpv_codes,
      [{'lot_ref': 'L1', 'cpv_codes': ['39100000'], 'contract_end': DATE '2026-12-31', 'value': 250000::BIGINT}] lots,
      [{'lot_ref': 'L1', 'tenders_received': 1::BIGINT}] awards, 9000000::BIGINT value, 'EUR' currency`);
    await con.run(`INSERT INTO n SELECT 'new', 'tender', 'https://example.org/b', 'competition', TIMESTAMP '2026-09-01 08:00:00',
      'ted', 'FI', 'Synthetic tender', 'Demo City', 'B1', ['39100000'], [], [], NULL, NULL`);
    await con.run(`INSERT INTO n SELECT 'missing', 'missing', 'https://example.org/c', 'competition', TIMESTAMP '2026-09-02 08:00:00',
      'ted', 'FI', 'No buyer', 'Demo City', NULL, ['39100000'], [], [], NULL, NULL`);
    await con.run('COPY n TO $path (FORMAT PARQUET)', { path });
  } finally {
    con.closeSync();
    instance.closeSync();
  }
  const result = await loadDataset(folder);
  assert.equal(result.summary.dataset_rows, 3);
  assert.equal(result.summary.notice_records, 2);
  assert.deepEqual(result.summary.skipped_rows, { no_buyer_id: 1 });
  app.ingest(result.notices);
  const report = app.report();
  assert.equal(report.candidate_pairs, 2);
  assert(report.cases.every((c) => c.lead_days === 599));
  assert.equal((await loadDataset(folder, 1)).summary.dataset_rows, 1);
  await assert.rejects(() => loadDataset(folder, -1));
});

const source = {
  id: 'source-1',
  title: 'Synthetic project',
  url: 'https://example.org/project',
  content_kind: 'page',
  text: 'Published 2026-01-15. The city approved construction of a new school.',
};
const finding = {
  id: 'source-1',
  buyer: 'Demo City',
  early_signal_type: 'new_building',
  source_publication_date: '2026-01-15',
  source_date_quote: '2026-01-15',
  signal_quote: 'The city approved construction of a new school.',
};
const searchReport = () => ({
  run_id: '../unsafe:run',
  as_of: '2026-11-28',
  sources: [source],
  findings: [finding],
  confirmed_cases: 9,
});

test('quotes must exist on a full page; dates, snippets and future claims stay unproven', () => {
  assert.equal(
    checkEvidence(finding, source, '2026-11-28').status,
    'candidate_needs_review',
  );
  for (const change of [
    { signal_quote: 'The city will buy one thousand microscopes.' },
    { source_date_quote: null },
    { source_publication_date: '2026-02-30' },
    { early_signal_type: 'published_tender' },
  ]) {
    assert.equal(
      checkEvidence({ ...finding, ...change }, source, '2026-11-28').status,
      'research_only',
    );
  }
  assert.equal(
    checkEvidence(finding, { ...source, content_kind: 'snippet' }, '2026-11-28')
      .status,
    'research_only',
  );
  assert.equal(
    checkEvidence(finding, source, '2025-12-31').status,
    'research_only',
  );
  const checked = checkReport(searchReport());
  assert.equal(checked.confirmed_cases, 0);
  assert.equal(
    (checked.findings as Record<string, unknown>[])[0].lead_days,
    null,
  );
  assert.throws(() => checkReport({ ...searchReport(), sources: [] }));
  assert.throws(() =>
    checkReport({ ...searchReport(), sources: [source, source] }),
  );
});

test('Obsidian exports rules and existing search reports, with safe file names and trace report', (t) => {
  const { app, folder } = setup(t);
  app.ingest(fixture());
  const vault = join(folder, 'vault');
  const rules = exportObsidian(app.report(true), vault, 'demo');
  assert.equal(readdirSync(join(rules.folder, 'Signals')).length, 4);
  assert(existsSync(join(rules.folder, 'report.json')));
  const search = exportObsidian(searchReport(), vault);
  assert(
    resolve(search.folder).startsWith(resolve(vault) + '\\') ||
      resolve(search.folder).startsWith(resolve(vault) + '/'),
  );
  assert.equal(readdirSync(join(search.folder, 'Sources')).length, 1);
  const body = readFileSync(
    join(
      search.folder,
      'Signals',
      readdirSync(join(search.folder, 'Signals'))[0],
    ),
    'utf8',
  );
  assert(body.includes('candidate_needs_review'));
  assert(body.includes('lead_days: null'));
});

test('download caches Parquet and removes failed partial files without a live request', async (t) => {
  const { folder } = setup(t);
  const original = globalThis.fetch;
  let calls = 0;
  t.after(() => {
    globalThis.fetch = original;
  });
  globalThis.fetch = (async () => {
    calls++;
    return new Response(Buffer.from('PAR1syntheticPAR1'));
  }) as typeof fetch;
  assert.equal((await downloadDataset(folder)).files[0].status, 'downloaded');
  assert.equal((await downloadDataset(folder)).files[0].status, 'cached');
  assert.equal(calls, 1);
  globalThis.fetch = (async () =>
    new Response('login', { status: 403 })) as typeof fetch;
  await assert.rejects(() => downloadDataset(join(folder, 'denied')));
  assert.deepEqual(readdirSync(join(folder, 'denied', 'data')), []);
  globalThis.fetch = (async () =>
    new Response('<html>login</html>')) as typeof fetch;
  await assert.rejects(() => downloadDataset(join(folder, 'html')));
  assert.deepEqual(readdirSync(join(folder, 'html', 'data')), []);
});

test('CLI demo, replay, export, quote check and vault commands work from a different directory', (t) => {
  const { folder } = setup(t);
  const run = (...args: string[]) => {
    const child = spawnSync(
      process.execPath,
      [join(ROOT, 'src/cli.ts'), ...args, '--data-dir', join(folder, 'cli')],
      { cwd: folder, encoding: 'utf8' },
    );
    assert.equal(child.status, 0, child.stderr);
    return JSON.parse(child.stdout);
  };
  assert.equal(run('demo').candidate_pairs, 3);
  assert.equal(
    run('report', '--demo', '--as-of', '2026-03-01').candidate_pairs,
    0,
  );
  const out = join(folder, 'report.json');
  run('export', out, '--demo');
  assert(existsSync(out));
  assert(
    run('export-obsidian', out, '--vault', join(folder, 'vault')).notes > 0,
  );
  const search = join(folder, 'search.json');
  writeJson(search, searchReport());
  assert.equal(run('check-quotes', search).evidence_check.candidates, 1);
  mkdirSync(join(folder, 'searches', 'one'), { recursive: true });
  writeJson(join(folder, 'searches', 'one', 'report.json'), searchReport());
  assert.equal(
    run(
      'export-obsidian',
      '--search-dir',
      join(folder, 'searches'),
      '--vault',
      join(folder, 'vault'),
    ).length,
    1,
  );
  const rejected = spawnSync(
    process.execPath,
    [join(ROOT, 'src/cli.ts'), 'import', out, '--dry-run'],
    { cwd: folder, encoding: 'utf8' },
  );
  assert.equal(rejected.status, 1);
});
