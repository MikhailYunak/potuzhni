import { z } from 'zod';

// The run API contract shared by the backend (run engine, CLI, `/api/runs`)
// and the frontend (search page, stream, results). Schemas validate at the
// edges; the types are inferred from them, so the two sides cannot drift.

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD');
const timestamp = z.string().datetime({ offset: true });

export const RunRouteSchema = z.enum(['A', 'B']);
export type RunRoute = z.infer<typeof RunRouteSchema>;

/** What the user asks for: `POST /api/runs` and the CLI `run` flags. */
export const RunInputSchema = z
  .object({
    route: RunRouteSchema,
    /** The company we look for tenders for. Optional for route A, required for B. */
    supplier: z.string().trim().default(''),
    /** Products the supplier sells. Route B needs at least one. */
    catalog: z.array(z.string().trim().min(1)).default([]),
    cpvPrefixes: z
      .array(z.string().regex(/^\d{2,8}$/, 'A CPV prefix has 2–8 digits'))
      .min(1, 'Pick at least one CPV prefix'),
    countries: z
      .array(z.string().regex(/^[A-Z]{2}$/, 'Use a two-letter country code'))
      .min(1, 'Pick at least one country'),
    /** Forecast date a: nothing published later may be used. */
    asOf: isoDate,
    /** Evaluation cutoff C: outcomes are checked up to this date. */
    evaluationThrough: isoDate,
  })
  .superRefine((input, ctx) => {
    if (input.asOf >= input.evaluationThrough) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['evaluationThrough'],
        message: 'The cutoff C must come after the forecast date a',
      });
    }
    if (input.route === 'B' && input.supplier === '') {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['supplier'],
        message: 'Route B needs the supplier',
      });
    }
    if (input.route === 'B' && input.catalog.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['catalog'],
        message: 'Route B needs at least one product',
      });
    }
  });
export type RunInput = z.infer<typeof RunInputSchema>;

/** `POST /api/runs` response. */
export const CreateRunResponseSchema = z.object({ runId: z.string().min(1) });
export type CreateRunResponse = z.infer<typeof CreateRunResponseSchema>;

export const StepStatusSchema = z.enum([
  'waiting',
  'running',
  'done',
  'skipped',
  'failed',
  'paused',
]);
export type StepStatus = z.infer<typeof StepStatusSchema>;

/** `run.finished` and `run.error` end a stream; route B pauses on `run.awaiting_export`. */
export const RunEventTypeSchema = z.enum([
  'step',
  'run.awaiting_export',
  'run.finished',
  'run.error',
]);
export type RunEventType = z.infer<typeof RunEventTypeSchema>;

/** One event of `GET /api/runs/:id/events` (SSE). The SSE id is `seq`. */
export const RunEventSchema = z.object({
  /** Increases by one per run; a reconnect replays events after the last seen. */
  seq: z.number().int().positive(),
  type: RunEventTypeSchema,
  step: z.string().nullable(),
  status: StepStatusSchema.nullable(),
  /** Short human-readable text for the live stream. */
  message: z.string(),
  ts: timestamp,
});
export type RunEvent = z.infer<typeof RunEventSchema>;

export const RunStatusSchema = z.enum([
  'running',
  'awaiting_export',
  'finished',
  'failed',
]);
export type RunStatus = z.infer<typeof RunStatusSchema>;

export const VerdictSchema = z.enum([
  'hit',
  'timing_miss',
  'already_open',
  'no_match',
  'unresolved',
]);
export type Verdict = z.infer<typeof VerdictSchema>;

export const ReviewVerdictSchema = z.enum([
  'supported',
  'contradicted',
  'needs_review',
]);
export type ReviewVerdict = z.infer<typeof ReviewVerdictSchema>;

/** An idea for where a purchase comes from. */
export const HypothesisSchema = z.object({
  id: z.string(),
  route: RunRouteSchema,
  /** The buyer, or the type of buyer. */
  buyer: z.string(),
  /** The package to be bought, in words. */
  scope: z.string(),
  cpv: z.string().nullable(),
  /** The event → purchase mechanism. */
  mechanism: z.string(),
  expectedSource: z.string(),
  /** What would disprove it. */
  disproof: z.string(),
  /** Route B only asks the search tool for admitted ideas. */
  searchDecision: z.enum(['searched', 'skipped', 'not_needed']),
  searchReason: z.string().nullable(),
  /** The saved prompt and the search tool's run ID, for route B. */
  prompt: z.string().nullable().default(null),
  externalRunId: z.string().nullable().default(null),
});
export type Hypothesis = z.infer<typeof HypothesisSchema>;

/** One dated piece of evidence X and its independent review. */
export const EvidenceSchema = z.object({
  id: z.string(),
  hypothesisId: z.string(),
  /** An exact quotation, or a structured public field. */
  kind: z.enum(['quote', 'field']),
  text: z.string(),
  /** Where in the source the text is (section, field name, page). */
  locator: z.string(),
  sourceTitle: z.string(),
  url: z.string().nullable(),
  noticeId: z.string().nullable(),
  lotId: z.string().nullable(),
  /** x: the earliest verifiable publication date, or null if unknown. */
  publishedAt: isoDate.nullable(),
  /** When it was fetched; never a substitute for `publishedAt`. */
  retrievedAt: isoDate,
  facts: z.array(z.string()),
  inferences: z.array(z.string()),
  review: z.object({
    verdict: ReviewVerdictSchema,
    reason: z.string(),
    citedEvidenceIds: z.array(z.string()),
  }),
});
export type Evidence = z.infer<typeof EvidenceSchema>;

/** A frozen forecast Y′: persisted before any outcome data is looked at. */
export const ForecastSchema = z.object({
  id: z.string(),
  hypothesisId: z.string(),
  evidenceIds: z.array(z.string()).min(1),
  buyer: z.string(),
  scope: z.string(),
  cpv: z.string().nullable(),
  site: z.string().nullable().default(null),
  /** a */
  asOf: isoDate,
  anchor: z.object({ label: z.string(), date: isoDate }).nullable(),
  /** L and U, inclusive. */
  from: isoDate,
  to: isoDate,
  method: z.string(),
  /** The formula and sample behind the window. */
  methodDetail: z.string(),
  /** True when the Forecast Agent proposed the window, not a fitted rule. */
  heuristic: z.boolean(),
  assumptions: z.array(z.string()),
  frozenAt: timestamp,
});
export type Forecast = z.infer<typeof ForecastSchema>;

/** What happened to a forecast: the first matching call Y, if any. */
export const OutcomeSchema = z.object({
  forecastId: z.string(),
  verdict: VerdictSchema,
  noticeId: z.string().nullable(),
  url: z.string().nullable(),
  /** y */
  publishedAt: isoDate.nullable(),
  /** y − x and y − a, in calendar days. */
  leadFromSignalDays: z.number().int().nullable(),
  leadFromForecastDays: z.number().int().nullable(),
  /** For a timing miss: whether the call came before L or after U. */
  timing: z.enum(['early', 'late']).nullable(),
  matchReason: z.string(),
  coverage: z.string(),
});
export type Outcome = z.infer<typeof OutcomeSchema>;

/** `GET /api/runs/:id/report`: the stored report, also while a run is paused. */
export const RunReportSchema = z.object({
  runId: z.string(),
  status: RunStatusSchema,
  input: RunInputSchema,
  /** True for mock or fixture runs: never show them as real proof. */
  synthetic: z.boolean().default(false),
  hypotheses: z.array(HypothesisSchema).default([]),
  evidence: z.array(EvidenceSchema).default([]),
  forecasts: z.array(ForecastSchema).default([]),
  outcomes: z.array(OutcomeSchema).default([]),
  /** Known cost in USD, or null when it is unknown. */
  costUsd: z.number().nonnegative().nullable().default(null),
});
export type RunReport = z.infer<typeof RunReportSchema>;
