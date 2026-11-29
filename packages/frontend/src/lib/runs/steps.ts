import type { RunStep, Verdict } from '@org/contracts';

export interface StepDef {
  id: RunStep;
  label: string;
}

// The pipeline of docs/plan.md, in order. The stream shows them all up front
// as "waiting".
export const RUN_STEPS: StepDef[] = [
  { id: 'generate', label: 'Hypothesis Generator' },
  {
    id: 'research',
    label: 'Researcher: signals (X) before the as-of date (C)',
  },
  {
    id: 'sources',
    label: 'Official records: TED plans and expiring contracts',
  },
  { id: 'forecast', label: 'Forecaster: freeze forecasts (Y′)' },
  { id: 'validate', label: 'Validation against actual tenders (Y)' },
  { id: 'locate', label: 'Locate projects on the map' },
  { id: 'report', label: 'Report' },
];

export const VERDICT_LABELS: Record<Verdict, string> = {
  hit: 'Hit',
  early: 'Early',
  late: 'Late',
  no_match: 'No match',
  before_c: 'Due before (C)',
  not_due: 'Not due yet',
  no_coverage: 'No tender source',
};
