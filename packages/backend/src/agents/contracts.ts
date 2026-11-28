import { z } from 'zod';

const text = z.string().trim().min(1).max(600);
const id = z.string().trim().min(1).max(200);
export const day = z.string().date();
export const cpv = z.string().regex(/^\d{2,8}$/);
export const country = z.string().regex(/^[A-Z]{2}$/);
const webUrl = z
  .string()
  .url()
  .refine((value) => /^https?:\/\//i.test(value));

export const agentInputSchema = z.object({
  route: z.enum(['A', 'B']),
  asOf: day,
  countries: z.array(country).min(1).max(8),
  products: z
    .array(
      z.object({
        id,
        name: text,
        cpvs: z.array(cpv).min(1).max(12),
      }),
    )
    .min(1)
    .max(12),
  priorSearches: z.array(text).max(50).default([]),
});

export const evidenceSchema = z.object({
  id,
  kind: z.enum(['notice', 'page', 'snippet']),
  url: webUrl,
  locator: text,
  sourceText: z.string().max(24_000),
  quote: text,
  publicationDate: day.nullable(),
  publicationQuote: text.nullable(),
  retrievedAt: z.string().datetime({ offset: true }).optional(),
  buyer: text.nullable(),
  country,
  cpvs: z.array(cpv).max(30),
  timingAnchor: z.object({ date: day, quote: text }).optional(),
});

export const hypothesisIdeaSchema = z.object({
  productId: id,
  country,
  cpv,
  buyerType: text,
  purchaseScope: text,
  pattern: z.enum([
    'expiry',
    'recurrence',
    'incumbent',
    'planning',
    'external_event',
  ]),
  mechanism: text,
  falsifier: text,
  evidenceIds: z.array(id).max(8),
  publicSearch: z
    .object({
      publisher: text,
      documentOrEvent: text,
      observableCheck: text,
      /** One to three plain search queries; at least one in the country's language. */
      queries: z.array(text).min(1).max(3),
    })
    .nullable(),
});

export const plannedHypothesisSchema = hypothesisIdeaSchema.extend({
  id,
  search: z.object({
    status: z.enum(['not_needed', 'ready', 'skipped']),
    reason: text,
    prompt: z.string().min(1).max(6000).nullable(),
  }),
});

export const searchExportSchema = z.object({
  hypothesisId: id,
  toolRunId: id,
  evidence: z.array(evidenceSchema).max(12),
});

export const agentPlanSchema = z.object({
  input: agentInputSchema,
  hypotheses: z.array(plannedHypothesisSchema),
  history: z.array(evidenceSchema),
});

export const calibrationSchema = z.object({
  pattern: hypothesisIdeaSchema.shape.pattern,
  country,
  cpv,
  anchorType: z.enum(['signal_date', 'documented_date']),
  through: day,
  offsets: z.array(z.number().int().min(-3650).max(3650)).min(5).max(1000),
  version: id,
});

export type AgentInput = z.infer<typeof agentInputSchema>;
export type Evidence = z.infer<typeof evidenceSchema>;
export type PlannedHypothesis = z.infer<typeof plannedHypothesisSchema>;
export type SearchExport = z.infer<typeof searchExportSchema>;
export type AgentPlan = z.infer<typeof agentPlanSchema>;
export type Calibration = z.infer<typeof calibrationSchema>;

export const candidateKey = (hypothesisId: string, evidenceId: string) =>
  JSON.stringify([hypothesisId, evidenceId]);

export interface Candidate {
  key: string;
  hypothesis: PlannedHypothesis;
  evidence: Evidence;
}

export const reviewSchema = z.object({
  key: z.string().min(1),
  verdict: z.enum(['supported', 'contradicted', 'needs_review']),
  timingAnchorSupported: z.boolean(),
  reason: text,
});

export type Review = z.infer<typeof reviewSchema>;

export const forecastSchema = z
  .object({
    key: z.string().min(1),
    hypothesisId: id,
    evidenceId: id,
    buyer: text,
    country,
    cpv,
    purchaseScope: text,
    x: day,
    asOf: day,
    anchor: day,
    from: day,
    to: day,
    method: z.enum(['calibrated', 'heuristic']),
    rationale: text,
    calibrationVersion: id.optional(),
    sampleSize: z.number().int().positive().optional(),
  })
  .refine(({ x, asOf, from, to }) => x <= asOf && asOf < from && from <= to, {
    message: 'Require signal date ≤ asOf < window start ≤ window end',
  });
export type Forecast = z.infer<typeof forecastSchema>;

export function cpvOverlaps(a: string, b: string): boolean {
  return a.startsWith(b) || b.startsWith(a);
}

export function containsQuote(source: string, quote: string): boolean {
  const normalize = (value: string) =>
    value.normalize('NFC').replace(/\s+/g, ' ').trim();
  return normalize(source).includes(normalize(quote));
}
