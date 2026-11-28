// Run shapes the UI needs. They mirror the shared contract that the run engine
// will publish (packages/backend/src/workflows/contracts.ts, see the project
// brief §3); align the field names here once it lands.

export type RunRoute = 'A' | 'B';

/** What the user asks for on the search page (`POST /api/runs`). */
export interface RunInput {
  route: RunRoute;
  supplier: string;
  /** Products the supplier sells, one per entry. Route B needs at least one. */
  catalog: string[];
  cpvPrefixes: string[];
  countries: string[];
  /** Forecast date a (YYYY-MM-DD): nothing published later may be used. */
  asOf: string;
  /** Evaluation cutoff C (YYYY-MM-DD): outcomes are checked up to this date. */
  evaluationThrough: string;
}

export type StepStatus =
  | 'waiting'
  | 'running'
  | 'done'
  | 'skipped'
  | 'failed'
  | 'paused';

export type RunEventType =
  | 'step'
  | 'run.awaiting_export'
  | 'run.finished'
  | 'run.error';

/** One event of `GET /api/runs/:id/events` (SSE), in sequence order. */
export interface RunEvent {
  seq: number;
  type: RunEventType;
  step: string | null;
  status: StepStatus | null;
  /** Short human-readable text for the live stream. */
  message: string;
  /** ISO timestamp. */
  ts: string;
}

export type RunStatus = 'running' | 'awaiting_export' | 'finished' | 'failed';

export type Verdict =
  | 'hit'
  | 'timing_miss'
  | 'already_open'
  | 'no_match'
  | 'unresolved';

/** The parts of `GET /api/runs/:id/report` the UI shows so far. */
export interface RunReport {
  runId: string;
  status: RunStatus;
  input: RunInput;
  /** True for mock or fixture runs: never show them as real proof. */
  synthetic: boolean;
  counts: {
    hypotheses: number;
    evidence: number;
    forecasts: number;
  };
  outcomes: Partial<Record<Verdict, number>>;
  /** Known cost in USD, or null when it is unknown. */
  costUsd: number | null;
}
