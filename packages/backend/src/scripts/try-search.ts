// Runs the search tool once from the command line (makes live, paid requests).
//   pnpm nx run backend:search-try --outputStyle=stream -- \
//     --id h1 --hypothesis "…" --query "…" [--query "…"] [--as-of 2026-06-01] [--engine brave]
//   pnpm nx run backend:search-try -- --resume search-RUN_ID
import '../config/load-env.js';
import { RunBudget } from '../ai/budget.js';
import { runSearch } from '../search-tool/index.js';
import type { Row } from '../search-tool/util.js';

const help = `search-try: one bounded live search (≤3 searches, ≤4 page reads, 1 JEV call, 1 extraction call)
  --hypothesis TEXT   the hypothesis in words (event -> purchase, buyer, scope)
  --query TEXT        search query, repeat up to 3 times
  --id ID             hypothesis ID (default: manual)
  --as-of YYYY-MM-DD  forecast date a; sources dated later are not evidence (default: today)
  --engine auto|brave|serpapi
  --resume search-…   continue a saved run with its saved settings`;

function parseArgs(argv: string[]) {
  const out: {
    hypothesis?: string;
    queries: string[];
    id?: string;
    asOf?: string;
    engine?: string;
    resume?: string;
  } = { queries: [] };
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i];
    const value = argv[i + 1];
    if (flag === '--help' || flag === '-h') return null;
    if (value === undefined || value.startsWith('--'))
      throw new Error(`${flag} needs a value`);
    i++;
    if (flag === '--hypothesis') out.hypothesis = value;
    else if (flag === '--query') out.queries.push(value);
    else if (flag === '--id') out.id = value;
    else if (flag === '--as-of') out.asOf = value;
    else if (flag === '--engine') out.engine = value;
    else if (flag === '--resume') out.resume = value;
    else throw new Error(`Unknown option ${flag}`);
  }
  return out;
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2).filter((a) => a !== '--'));
  if (!args || (!args.resume && !args.hypothesis)) {
    console.log(help);
    return;
  }
  const budget = new RunBudget();
  const report = await runSearch(
    args.resume
      ? { resume: args.resume, budget }
      : {
          hypothesisId: args.id ?? 'manual',
          hypothesis: args.hypothesis,
          queries: args.queries,
          asOf: args.asOf,
          engine: args.engine as 'auto' | 'brave' | 'serpapi' | undefined,
          budget,
        },
  );
  const findings = (report.findings as Row[]) ?? [];
  console.log(
    JSON.stringify(
      {
        run_id: report.run_id,
        reused: report.reused ?? false,
        as_of: report.as_of,
        engine: report.engine,
        search_results: report.search_results,
        screening: report.screening,
        analysis_complete: report.analysis_complete,
        findings: findings.map((f) => ({
          id: f.id,
          status: f.status,
          type: f.early_signal_type,
          stance: f.hypothesis_stance,
          rejection: f.rejection,
          buyer: f.buyer,
          date: f.source_publication_date,
          quote: f.signal_quote,
          locator: f.locator,
          url: f.url,
        })),
        errors: report.errors,
        cost_usd: report.cost_usd,
        report_path: report.report_path,
        obsidian_dir: report.obsidian_dir,
      },
      null,
      2,
    ),
  );
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
