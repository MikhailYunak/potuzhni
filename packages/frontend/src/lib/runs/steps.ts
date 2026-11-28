import type { RunRoute, Verdict } from '@org/contracts';

export interface StepDef {
  id: string;
  label: string;
}

// The workflow steps per route (project brief §1). The stream shows them all
// up front as "waiting"; a step the backend sends that is not listed here is
// appended at the end under its own id.
const SHARED_TAIL: StepDef[] = [
  { id: 'review', label: 'Evidence Reviewer checks X' },
  { id: 'dating', label: 'Publication window' },
  { id: 'freeze', label: 'Freeze forecasts Y′' },
  { id: 'verify', label: 'Reveal tenders Y and verify' },
  { id: 'report', label: 'Write the report' },
];

export const RUN_STEPS: Record<RunRoute, StepDef[]> = {
  A: [
    { id: 'history', label: 'Read procurement history as of a' },
    { id: 'generate', label: 'Hypothesis Generator' },
    { id: 'evidence', label: 'Ground hypotheses in notice and lot records' },
    ...SHARED_TAIL,
  ],
  B: [
    { id: 'generate', label: 'Hypothesis Generator' },
    { id: 'admission', label: 'Search-worthiness checks' },
    { id: 'export', label: 'Search tool export' },
    { id: 'import', label: 'Import the Obsidian export' },
    ...SHARED_TAIL,
  ],
};

export const ROUTE_LABELS: Record<RunRoute, string> = {
  A: 'Patterns in procurement history',
  B: 'New demand from supplier products',
};

export const ROUTE_HINTS: Record<RunRoute, string> = {
  A: 'Finds X in dated notice and lot records: recurring purchases, contract and framework expiries, award patterns, plans and consultations.',
  B: 'Proposes a public event → purchase mechanism from the product catalog, then searches public sources for it through the search tool.',
};

export const VERDICT_LABELS: Record<Verdict, string> = {
  hit: 'Hit',
  timing_miss: 'Timing miss',
  already_open: 'Already open',
  no_match: 'No match',
  unresolved: 'Unresolved',
};
