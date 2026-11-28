// Route B handoff: runs the search tool for every approved hypothesis of a plan and
// turns its code-checked findings into the Evidence contract the Evidence Reviewer
// reads. Replaces the manual "run the tool, import its export" step.
import { BudgetExceededError, type RunBudget } from '../ai/budget.js';
import { publicLink } from '../clients/search/web-search.js';
import { fold } from '../search-tool/evidence.js';
import { runSearch, type SearchToolOptions } from '../search-tool/index.js';
import type { Row } from '../search-tool/util.js';
import {
  type AgentPlan,
  type Evidence,
  evidenceSchema,
  type PlannedHypothesis,
  type SearchExport,
  searchExportSchema,
} from './contracts.js';

/** Findings the reviewer sees: candidates and code-checked counter-evidence. */
const EXPORTED_STATUSES = new Set([
  'candidate_needs_review',
  'counter_evidence',
]);
/** Source passage size per evidence item (the contract allows 24 000). */
const SOURCE_TEXT_MAX = 12_000;
/** Context kept on each side of a quote when a long source is cut. */
const QUOTE_WINDOW = 1_500;
const MAX_EVIDENCE = 12;

const clip = (value: unknown, max = 600): string =>
  String(value ?? '')
    .trim()
    .slice(0, max);

/** The hypothesis as one text for the search tool's ranking and extraction. */
export function hypothesisText(h: PlannedHypothesis): string {
  return [
    `${h.buyerType} in ${h.country}: ${h.purchaseScope} (CPV ${h.cpv}).`,
    `Mechanism: ${h.mechanism}`,
    h.publicSearch ? `Observable check: ${h.publicSearch.observableCheck}` : '',
    `Falsifier: ${h.falsifier}`,
  ]
    .filter(Boolean)
    .join('\n')
    .slice(0, 2000);
}

/**
 * The passage of a source that holds every quote: the whole (normalized) text when
 * short, otherwise the windows around the quotes. Null when a quote is not in it,
 * so evidence the reviewer cannot trace is never exported.
 */
export function sourceExcerpt(text: string, quotes: string[]): string | null {
  const folded = fold(text);
  const wanted = quotes.map(fold).filter(Boolean);
  let excerpt = folded;
  if (folded.length > SOURCE_TEXT_MAX) {
    const spans = wanted
      .flatMap((quote) => {
        const at = folded.indexOf(quote);
        return at < 0
          ? []
          : [
              [
                Math.max(0, at - QUOTE_WINDOW),
                Math.min(folded.length, at + quote.length + QUOTE_WINDOW),
              ],
            ];
      })
      .sort((a, b) => a[0] - b[0]);
    const merged: number[][] = [];
    for (const span of spans) {
      const last = merged.at(-1);
      if (last && span[0] <= last[1]) last[1] = Math.max(last[1], span[1]);
      else merged.push([...span]);
    }
    excerpt = merged
      .map(([start, end]) => folded.slice(start, end))
      .join(' […] ');
  }
  return excerpt.length <= SOURCE_TEXT_MAX &&
    wanted.every((quote) => excerpt.includes(quote))
    ? excerpt
    : null;
}

/** Maps one search tool report to the reviewer's handoff for its hypothesis. */
export function toSearchExport(
  report: Row,
  hypothesis: PlannedHypothesis,
): { handoff: SearchExport; dropped: { id: string; reason: string }[] } {
  const sources = new Map(
    ((report.sources as Row[]) ?? []).map((s) => [String(s.id), s]),
  );
  const evidence: Evidence[] = [];
  const dropped: { id: string; reason: string }[] = [];
  for (const finding of (report.findings as Row[]) ?? []) {
    if (!EXPORTED_STATUSES.has(String(finding.status))) continue;
    const id = `${report.run_id}:${finding.id}`;
    const source = sources.get(String(finding.id));
    const anchor = finding.timing_anchor as
      | { date: string; quote: string }
      | null
      | undefined;
    // The source's exact wording (the model's copy may differ in hyphenation).
    const quote = clip(finding.signal_quote_exact ?? finding.signal_quote);
    const dateQuote =
      finding.source_date_quote_exact ?? finding.source_date_quote;
    const publicationQuote = dateQuote ? clip(dateQuote) : null;
    const timingAnchor = anchor
      ? { date: anchor.date, quote: clip(anchor.quote) }
      : undefined;
    const sourceText = source
      ? sourceExcerpt(
          String(source.text),
          [quote, publicationQuote, timingAnchor?.quote].filter(
            (q): q is string => !!q,
          ),
        )
      : null;
    if (!source || sourceText === null) {
      dropped.push({ id, reason: 'quote_not_in_source_passage' });
      continue;
    }
    let url: string;
    try {
      url = publicLink(source.final_url ?? source.url);
    } catch {
      dropped.push({ id, reason: 'invalid_source_url' });
      continue;
    }
    const parsed = evidenceSchema.safeParse({
      id,
      kind: source.content_kind === 'page' ? 'page' : 'snippet',
      url,
      locator: clip(
        finding.locator ??
          `${source.page_kind === 'pdf' ? 'PDF' : 'Web page'} text`,
      ),
      sourceText,
      quote,
      publicationDate: finding.source_publication_date ?? null,
      publicationQuote,
      retrievedAt: source.retrieved_at ?? undefined,
      buyer: finding.buyer ? clip(finding.buyer) : null,
      country: hypothesis.country,
      cpvs: [hypothesis.cpv],
      timingAnchor,
    });
    if (parsed.success) evidence.push(parsed.data);
    else dropped.push({ id, reason: 'not_a_valid_evidence_record' });
  }
  return {
    handoff: searchExportSchema.parse({
      hypothesisId: hypothesis.id,
      toolRunId: String(report.run_id),
      evidence: evidence.slice(0, MAX_EVIDENCE),
    }),
    dropped,
  };
}

/**
 * A search is complete when its extraction finished, or when the engines answered
 * with no results. A provider failure is not a completed search with no findings.
 */
export function searchCompleted(report: Row): boolean {
  const codes = ((report.errors as Row[]) ?? []).map((e) => e.code);
  return (
    report.analysis_complete === true ||
    (codes.includes('no_search_results') &&
      !codes.includes('search_unavailable'))
  );
}

export interface SearchRunSummary {
  hypothesisId: string;
  toolRunId: string;
  completed: boolean;
  searchResults: number;
  candidates: number;
  counterEvidence: number;
  exported: number;
  dropped: { id: string; reason: string }[];
  errors: string[];
  costUsd: number;
}

export interface PlanSearchOptions {
  budget: RunBudget;
  /** Where the search tool saves its runs (inside the agent run folder). */
  folder: string;
  /** Completed handoffs of earlier attempts; their hypotheses are not searched again. */
  existing?: SearchExport[];
  /** Unfinished search runs by hypothesis ID; they are resumed, not restarted. */
  unfinished?: Record<string, string>;
  engine?: SearchToolOptions['engine'];
  /** Replaces the search tool in tests. */
  search?: (options: SearchToolOptions) => Promise<Row>;
}

export interface PlanSearchResult {
  exports: SearchExport[];
  runs: SearchRunSummary[];
  /** Hypotheses whose search did not complete, with the run to resume. */
  unfinished: Record<string, string>;
  stoppedBy: 'budget' | null;
}

/** Searches every approved route B hypothesis that has no completed handoff yet. */
export async function runPlanSearches(
  plan: AgentPlan,
  options: PlanSearchOptions,
): Promise<PlanSearchResult> {
  const exports = [...(options.existing ?? [])];
  const unfinished = { ...(options.unfinished ?? {}) };
  const runs: SearchRunSummary[] = [];
  const search = options.search ?? runSearch;
  if (plan.input.route !== 'B')
    return { exports, runs, unfinished, stoppedBy: null };
  for (const hypothesis of plan.hypotheses) {
    if (hypothesis.search.status !== 'ready' || !hypothesis.publicSearch)
      continue;
    if (exports.some((e) => e.hypothesisId === hypothesis.id)) continue;
    const resume = unfinished[hypothesis.id];
    let report: Row;
    try {
      report = await search(
        resume
          ? { resume, budget: options.budget, folder: options.folder }
          : {
              hypothesisId: hypothesis.id,
              hypothesis: hypothesisText(hypothesis),
              queries: hypothesis.publicSearch.queries,
              asOf: plan.input.asOf,
              engine: options.engine,
              budget: options.budget,
              folder: options.folder,
            },
      );
    } catch (error) {
      if (error instanceof BudgetExceededError)
        return { exports, runs, unfinished, stoppedBy: 'budget' };
      throw error;
    }
    const completed = searchCompleted(report);
    const { handoff, dropped } = toSearchExport(report, hypothesis);
    if (completed) {
      exports.push(handoff);
      delete unfinished[hypothesis.id];
    } else {
      unfinished[hypothesis.id] = String(report.run_id);
    }
    runs.push({
      hypothesisId: hypothesis.id,
      toolRunId: String(report.run_id),
      completed,
      searchResults: Number(report.search_results ?? 0),
      candidates: Number(report.candidates ?? 0),
      counterEvidence: Number(report.counter_evidence ?? 0),
      exported: completed ? handoff.evidence.length : 0,
      dropped,
      errors: ((report.errors as Row[]) ?? []).map((e) => String(e.code)),
      costUsd: Number(report.cost_usd ?? 0),
    });
  }
  return { exports, runs, unfinished, stoppedBy: null };
}
