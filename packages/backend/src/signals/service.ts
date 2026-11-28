import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

type Row = Record<string, unknown>;
export type SignalMode = 'demo' | 'rules' | 'search';
export interface SignalInput {
  mode: SignalMode;
  engine?: 'auto' | 'brave' | 'serpapi';
  queries?: string[];
}
export interface SignalJob extends SignalInput {
  id: string;
  status: 'running' | 'complete' | 'partial' | 'failed';
  createdAt: string;
  finishedAt: string | null;
  error: string | null;
  report?: ReturnType<typeof presentReport>;
}

export function workspaceRoot() {
  let folder = dirname(fileURLToPath(import.meta.url));
  while (!existsSync(join(folder, 'pnpm-workspace.yaml'))) {
    const parent = dirname(folder);
    if (parent === folder) throw new Error('Workspace root not found');
    folder = parent;
  }
  return folder;
}

const rows = (value: unknown): Row[] => (Array.isArray(value) ? value : []);
const text = (value: unknown): string | null =>
  typeof value === 'string' ? value : null;
function link(value: unknown): string | null {
  try {
    const url = new URL(String(value));
    return ['https:', 'http:'].includes(url.protocol) &&
      !url.username &&
      !url.password
      ? url.href
      : null;
  } catch {
    return null;
  }
}

// Return evidence fields only. Full page text and model traces stay on disk.
export function presentReport(raw: Row, mode: SignalMode) {
  const search = mode === 'search';
  return {
    kind: search ? ('search' as const) : ('rules' as const),
    demo: mode === 'demo',
    asOf: text(raw.as_of),
    runId: search ? text(raw.run_id) : null,
    sourceCount: search ? rows(raw.sources).length : Number(raw.signals ?? 0),
    errors: rows(raw.errors)
      .map((e) => text(e.code))
      .filter(Boolean),
    findings: rows(search ? raw.findings : raw.cases).map((item) => ({
      id: String(item.id),
      buyer: text(item.buyer),
      cpvCodes: search ? [] : rows(item.cpv_codes).map(String),
      source: search ? null : text(item.signal_source),
      type: text(search ? item.early_signal_type : item.rule),
      summary: text(search ? item.signal_summary : item.reason),
      quote: text(search ? item.signal_quote : item.evidence),
      dateQuote: search ? text(item.source_date_quote) : null,
      signalDate: text(
        search ? item.source_publication_date : item.signal_date,
      ),
      tenderDate: search ? null : text(item.tender_date),
      leadDays:
        !search && typeof item.lead_days === 'number' ? item.lead_days : null,
      url: link(search ? item.url : item.signal_url),
      tenderUrl: search ? null : link(item.tender_url),
      status: text(item.status) ?? 'needs_review',
      quoteFound: search ? item.quote_found_in_material === true : null,
      ruleVersion: search ? null : text(item.rule_version),
      ruleParameters: search ? null : (item.rule_parameters ?? null),
      hypotheses: rows(item.purchase_hypotheses).map((h) => ({
        item: text(h.item),
        reason: text(h.reason),
      })),
    })),
  };
}

export type CliRunner = (
  args: string[],
  root: string,
) => Promise<{ code: number; output: string }>;
export const runCli: CliRunner = (args, root) =>
  new Promise((resolve, reject) => {
    const child = spawn(
      process.execPath,
      [join(root, 'TS-script_buscar/src/cli.ts'), ...args],
      {
        cwd: join(root, 'TS-script_buscar'),
        env: process.env,
        windowsHide: true,
        stdio: ['ignore', 'pipe', 'ignore'],
      },
    );
    let output = '';
    const stopOnExit = () => {
      child.kill();
    };
    process.once('exit', stopOnExit);
    let stopped = false;
    const timer = setTimeout(() => {
      stopped = true;
      child.kill();
    }, 10 * 60_000);
    child.stdout.on('data', (data: Buffer) => {
      if (output.length + data.length > 2_000_000) {
        stopped = true;
        child.kill();
      } else output += data.toString('utf8');
    });
    child.once('error', () => {
      process.removeListener('exit', stopOnExit);
      clearTimeout(timer);
      reject(new Error('CLI could not start'));
    });
    child.once('close', (code) => {
      process.removeListener('exit', stopOnExit);
      clearTimeout(timer);
      if (stopped) reject(new Error('CLI limit reached'));
      else resolve({ code: code ?? 1, output });
    });
  });

export class SignalJobs {
  private active: string | null = null;
  private readonly folder: string;
  constructor(
    private readonly root = workspaceRoot(),
    private readonly runner = runCli,
    folder?: string,
  ) {
    this.folder = folder ?? join(root, 'data/signals');
    mkdirSync(join(this.folder, 'jobs'), { recursive: true });
    for (const job of this.list()) {
      if (job.status === 'running')
        this.save({
          ...job,
          status: 'failed',
          finishedAt: new Date().toISOString(),
          error:
            'Server stopped. Start a new run when the old process has stopped.',
        });
    }
  }
  private save(job: SignalJob) {
    const path = join(this.folder, 'jobs', `${job.id}.json`);
    writeFileSync(`${path}.tmp`, JSON.stringify(job));
    renameSync(`${path}.tmp`, path);
  }
  get(id: string): SignalJob | null {
    if (!/^[a-f0-9-]{36}$/.test(id)) return null;
    try {
      return JSON.parse(
        readFileSync(join(this.folder, 'jobs', `${id}.json`), 'utf8'),
      );
    } catch {
      return null;
    }
  }
  list(): SignalJob[] {
    return readdirSync(join(this.folder, 'jobs'))
      .filter((f) => f.endsWith('.json'))
      .flatMap((f) => {
        const job = this.get(f.slice(0, -5));
        return job ? [job] : [];
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  start(input: SignalInput): SignalJob | null {
    if (this.active) return null;
    const job: SignalJob = {
      ...input,
      id: randomUUID(),
      status: 'running',
      createdAt: new Date().toISOString(),
      finishedAt: null,
      error: null,
    };
    this.save(job);
    this.active = job.id;
    void this.execute(job);
    return job;
  }
  private async execute(job: SignalJob) {
    try {
      const args =
        job.mode === 'demo'
          ? ['demo']
          : job.mode === 'rules'
            ? ['report']
            : ['search', '--engine', job.engine ?? 'auto'];
      if (job.mode === 'demo')
        args.push('--data-dir', join(this.folder, 'demo'));
      if (job.mode === 'search') {
        args.push(
          '--search-dir',
          join(this.root, 'TS-script_buscar/data/search-tests'),
        );
        for (const query of job.queries ?? []) args.push('--query', query);
      }
      const result = await this.runner(args, this.root);
      let raw = JSON.parse(result.output) as Row;
      if (job.mode === 'search') {
        if (
          typeof raw.run_id !== 'string' ||
          !/^search-\d+(?:-[a-f0-9]+)?$/.test(raw.run_id)
        )
          throw new Error('Invalid run ID');
        raw = JSON.parse(
          readFileSync(
            join(
              this.root,
              'TS-script_buscar/data/search-tests',
              raw.run_id,
              'report.json',
            ),
            'utf8',
          ),
        );
      } else if (result.code !== 0) throw new Error('CLI failed');
      job.report = presentReport(raw, job.mode);
      job.status = result.code === 0 ? 'complete' : 'partial';
      if (job.status === 'partial')
        job.error = 'Search is incomplete. Available evidence is shown below.';
    } catch {
      job.status = 'failed';
      job.error =
        'Run failed. Check the CLI installation and server API settings. No private diagnostic is shown.';
    } finally {
      job.finishedAt = new Date().toISOString();
      try {
        this.save(job);
      } finally {
        this.active = null;
      }
    }
  }
}
