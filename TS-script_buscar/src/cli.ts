import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';
import { resolve, join, basename } from 'node:path';
import { readdirSync, existsSync } from 'node:fs';
import { day, readJson, readNotices } from './notices.ts';
import { Viran, writeJson } from './service.ts';
import { downloadDataset, loadDataset, writeJsonl } from './dataset.ts';
import { ruleOptions } from './rules.ts';
import { checkReport } from './evidence.ts';
import { exportObsidian } from './obsidian.ts';
import { loadSettings } from './settings.ts';
import { runSearch } from './search.ts';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const HELP = `Viran TypeScript. Node.js 24+. No Python or Atlas runtime.

  npm start -- demo
  npm start -- download-dataset [--dir FOLDER] [--documents]
  npm start -- import-dataset [--dir FOLDER] [--limit N] [--dry-run] [--jsonl FILE]
  npm start -- import FILE
  npm start -- report [--demo] [--as-of YYYY-MM-DD]
  npm start -- export FILE [--demo] [--as-of YYYY-MM-DD]
  npm start -- review CASE_ID confirmed|rejected --note TEXT [--demo]
  npm start -- check-quotes FILE [--as-of YYYY-MM-DD] [--out FILE]
  npm start -- export-obsidian FILE [--vault FOLDER]
  npm start -- export-obsidian --search-dir FOLDER [--vault FOLDER]
  npm start -- status
  npm start -- search [--engine auto|brave|serpapi] [--query TEXT] [--env-file FILE]
  npm start -- search --resume RUN_ID [--env-file FILE]

All commands: --data-dir FOLDER (default: this package's data/viran).
Rule commands: --weak-min-value N --weak-currency EUR --weak-max-days N.
Defaults are test hypotheses: 100000 EUR and 1095 days.
Download needs accepted Hugging Face terms and HF_TOKEN in the process environment.
Only search makes search and model calls. It may use paid quota.
Search: up to 3 queries, 6 pages, 1 JEV call and 1 analysis call per attempt.
Use repeated --query flags for up to three queries. --search-dir sets the run folder.
Search --as-of sets a reference date; live search is not a historical replay.
Exported text must be checked for personal data.
`;
function integer(value: string | undefined): number | undefined {
  if (value === undefined) return undefined;
  if (
    !/^\d+$/.test(value) ||
    !Number.isSafeInteger(Number(value)) ||
    Number(value) < 1
  )
    throw new Error('Use a positive integer');
  return Number(value);
}
async function main(): Promise<void> {
  const { positionals, values: flags } = parseArgs({
    allowPositionals: true,
    strict: true,
    options: {
      help: { type: 'boolean', short: 'h' },
      demo: { type: 'boolean' },
      'dry-run': { type: 'boolean' },
      documents: { type: 'boolean' },
      'data-dir': { type: 'string' },
      dir: { type: 'string' },
      limit: { type: 'string' },
      jsonl: { type: 'string' },
      'as-of': { type: 'string' },
      note: { type: 'string' },
      out: { type: 'string' },
      vault: { type: 'string' },
      'search-dir': { type: 'string' },
      'weak-min-value': { type: 'string' },
      'weak-currency': { type: 'string' },
      'weak-max-days': { type: 'string' },
      engine: { type: 'string' },
      query: { type: 'string', multiple: true },
      resume: { type: 'string' },
      'env-file': { type: 'string' },
    },
  });
  if (flags.help || !positionals.length) {
    console.log(HELP);
    return;
  }
  const [command, file, verdict] = positionals;
  const arities: Record<string, number[]> = {
    demo: [1],
    status: [1],
    report: [1],
    export: [2],
    import: [2],
    review: [3],
    'download-dataset': [1],
    'import-dataset': [1],
    'check-quotes': [2],
    'export-obsidian': [1, 2],
    search: [1],
  };
  if (!arities[command]?.includes(positionals.length))
    throw new Error('Unknown command or invalid arguments. Use --help');
  const ruleFlags = ['weak-min-value', 'weak-currency', 'weak-max-days'];
  const allowed: Record<string, string[]> = {
    demo: ruleFlags,
    status: [],
    report: ['demo', 'as-of', ...ruleFlags],
    export: ['demo', 'as-of', ...ruleFlags],
    import: [],
    review: ['demo', 'note', ...ruleFlags],
    'download-dataset': ['dir', 'documents'],
    'import-dataset': ['dir', 'limit', 'dry-run', 'jsonl'],
    'check-quotes': ['as-of', 'out'],
    'export-obsidian': ['search-dir', 'vault'],
    search: ['engine', 'query', 'resume', 'env-file', 'search-dir', 'as-of'],
  };
  if (
    Object.keys(flags).some(
      (k) => !['data-dir', ...allowed[command]].includes(k),
    )
  )
    throw new Error('Unsupported command option');
  const asOf = flags['as-of'] ? day(flags['as-of']) : undefined;
  // Reject unsupported replay flags rather than silently exporting current data.
  if (asOf && !['report', 'export', 'check-quotes', 'search'].includes(command))
    throw new Error('--as-of is supported by report, export and check-quotes');
  const config = ruleOptions({
    ...(flags['weak-min-value']
      ? { weakMinValue: Number(flags['weak-min-value']) }
      : {}),
    ...(flags['weak-currency']
      ? { weakCurrency: flags['weak-currency'].toUpperCase() }
      : {}),
    ...(flags['weak-max-days']
      ? { weakMaxDays: integer(flags['weak-max-days'])! }
      : {}),
  });
  const datasetDir = resolve(
    flags.dir ?? join(ROOT, 'data/hf/win-before-the-tender-drops'),
  );
  let result: unknown;
  if (command === 'search') {
    const report = await runSearch({
      folder: resolve(flags['search-dir'] ?? join(ROOT, 'data/search-tests')),
      env: loadSettings(ROOT, flags['env-file']),
      engine: flags.engine,
      queries: flags.query,
      asOf,
      resume: flags.resume,
    });
    const findings = report.findings as Record<string, unknown>[];
    result = {
      run_id: report.run_id,
      report: report.report_path,
      search_results: report.search_results,
      fetched_pages: (report.sources as Record<string, unknown>[]).filter(
        (s) => s.content_kind === 'page',
      ).length,
      analyzed: findings.length,
      candidates: findings.filter((f) => f.status === 'candidate_needs_review')
        .length,
      analysis_complete: report.analysis_complete,
      reused: report.reused ?? false,
      errors: report.errors,
    };
    if (!report.analysis_complete) process.exitCode = 1;
  } else if (command === 'download-dataset')
    result = await downloadDataset(datasetDir, flags.documents);
  else if (command === 'check-quotes') {
    result = checkReport(readJson(file), asOf);
    if (flags.out) writeJson(flags.out, result);
  } else if (command === 'export-obsidian') {
    const vault = resolve(flags.vault ?? join(ROOT, 'obsidian'));
    if (flags['search-dir']) {
      if (file) throw new Error('Use a file or --search-dir');
      const folder = resolve(flags['search-dir']);
      const paths = readdirSync(folder, { withFileTypes: true })
        .filter((e) => e.isDirectory())
        .map((e) => join(folder, e.name, 'report.json'))
        .filter(existsSync);
      result = paths.map((path) =>
        exportObsidian(readJson(path), vault, basename(resolve(path, '..'))),
      );
    } else {
      if (!file) throw new Error('A report file is required');
      result = exportObsidian(readJson(file), vault, basename(file));
    }
  } else if (command === 'import-dataset' && flags['dry-run']) {
    const loaded = await loadDataset(datasetDir, integer(flags.limit));
    if (flags.jsonl) writeJsonl(flags.jsonl, loaded.notices);
    result = loaded.summary;
  } else {
    const app = new Viran(
      resolve(flags['data-dir'] ?? join(ROOT, 'data/viran')),
    );
    try {
      switch (command) {
        case 'demo':
          app.ingest(readNotices(join(ROOT, 'examples/demo.json')));
          result = app.report(true, undefined, config);
          break;
        case 'import':
          result = app.ingest(readNotices(file));
          break;
        case 'import-dataset': {
          const loaded = await loadDataset(datasetDir, integer(flags.limit));
          if (flags.jsonl) writeJsonl(flags.jsonl, loaded.notices);
          result = { ...loaded.summary, import: app.ingest(loaded.notices) };
          break;
        }
        case 'report':
          result = app.report(flags.demo, asOf, config);
          break;
        case 'export':
          result = app.report(flags.demo, asOf, config);
          writeJson(file, result);
          break;
        case 'review':
          result = app.review(
            file,
            verdict,
            flags.note ?? '',
            flags.demo,
            config,
          );
          break;
        case 'status':
          result = {
            real_notices: app.notices().length,
            demo_notices: app.notices(true).length,
          };
          break;
      }
    } finally {
      app.close();
    }
  }
  console.log(JSON.stringify(result, null, 2));
}
main().catch(() => {
  // Parser and provider errors can contain input text. Never print them.
  console.error(
    'Command failed. Check arguments, input format, dates and paths. Use --help. For downloads, accept dataset terms and set HF_TOKEN. No private diagnostic is logged.',
  );
  process.exitCode = 1;
});
