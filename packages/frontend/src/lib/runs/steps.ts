import type { Verdict } from '@org/contracts';

export interface StepDef {
  id: string;
  label: string;
}

// The workflow steps (project brief §1). The stream shows them all up front
// as "waiting"; a step the backend sends that is not listed here is appended
// at the end under its own id.
export const RUN_STEPS: StepDef[] = [
  { id: 'history', label: 'Read procurement history as of a' },
  { id: 'generate', label: 'Hypothesis Generator' },
  { id: 'evidence', label: 'Ground hypotheses in notice and lot records' },
  { id: 'review', label: 'Evidence Reviewer checks X' },
  { id: 'dating', label: 'Publication window' },
  { id: 'freeze', label: 'Freeze forecasts Y′' },
  { id: 'verify', label: 'Reveal tenders Y and verify' },
  { id: 'report', label: 'Write the report' },
];

export const VERDICT_LABELS: Record<Verdict, string> = {
  hit: 'Hit',
  timing_miss: 'Timing miss',
  already_open: 'Already open',
  no_match: 'No match',
  unresolved: 'Unresolved',
};
