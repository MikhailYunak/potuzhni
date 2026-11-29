import { z } from 'zod';

// The run contract shared by the backend (pipeline, CLI, `/api/runs`) and the
// frontend (search form, live stream, report). Terms (docs/plan.md):
//   C  — the as-of date: signals must be published before it.
//   X  — a dated public event found by the Researcher.
//   Y′ — the tender we predict from X (frozen before validation).
//   Y  — the real tender published after C that we check Y′ against.
// Records carry only what the next step needs, plus `ts` for the log.

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD');
const timestamp = z.string().datetime({ offset: true });

export const RegionSchema = z.enum([
  'EUROPE',
  'ASIA',
  'MIDDLE_EAST',
  'AFRICA',
  'NORTH_AMERICA',
  'SOUTH_AMERICA',
  'OCEANIA',
]);
export type Region = z.infer<typeof RegionSchema>;

export const REGION_LABELS: Record<Region, string> = {
  EUROPE: 'Europe',
  ASIA: 'Asia',
  MIDDLE_EAST: 'Middle East',
  AFRICA: 'Africa',
  NORTH_AMERICA: 'North America',
  SOUTH_AMERICA: 'South & Central America',
  OCEANIA: 'Oceania',
};

/** What the user asks for: the body of `POST /api/runs` and the CLI flags. */
export const RunInputSchema = z.object({
  /** The sphere: one CPV prefix (2–8 digits) the run searches in. */
  cpvPrefix: z.string().regex(/^\d{2,8}$/, 'A CPV prefix has 2–8 digits'),
  /** Optional refinement inside the sphere, e.g. "insulation". */
  domain: z.string().trim().max(200).default(''),
  /** ISO-2 codes. With no countries and no regions: the whole world. */
  countries: z
    .array(z.string().regex(/^[A-Z]{2}$/, 'Use a two-letter country code'))
    .default([]),
  /** World regions to search, next to any countries. */
  regions: z.array(RegionSchema).default([]),
  /** Optional city: official records are limited to its buyers. */
  city: z.string().trim().max(100).default(''),
  /**
   * all: hypotheses researched on official websites plus official records;
   * official: official records only (no web search).
   */
  sources: z.enum(['all', 'official']).default('all'),
  /** C: only what was published before this day may be used. */
  asOf: isoDate,
});
export type RunInput = z.infer<typeof RunInputSchema>;

/** "Europe, Japan", or "the whole world" when nothing is chosen. */
export function describeArea(
  input: {
    countries: readonly string[];
    regions?: readonly Region[];
    city?: string;
  },
  name: (code: string) => string,
): string {
  const parts = [
    ...(input.city ? [input.city] : []),
    ...(input.regions ?? []).map((r) => REGION_LABELS[r]),
    ...input.countries.map(name),
  ];
  return parts.length ? parts.join(', ') : 'the whole world';
}

/** True when a run is limited to the listed countries only. */
export const onlyCountries = (input: {
  countries: readonly string[];
  regions?: readonly Region[];
}) => input.countries.length > 0 && !(input.regions ?? []).length;

export const RunStepSchema = z.enum([
  'generate',
  'research',
  'sources',
  'forecast',
  'validate',
  'locate',
  'report',
]);
export type RunStep = z.infer<typeof RunStepSchema>;

export const StepStatusSchema = z.enum([
  'waiting',
  'running',
  'done',
  'skipped',
  'failed',
]);
export type StepStatus = z.infer<typeof StepStatusSchema>;

export const RunStatusSchema = z.enum(['running', 'finished', 'failed']);
export type RunStatus = z.infer<typeof RunStatusSchema>;

/** 1 · Generator: an event X that would lead to a tender in the sphere. */
export const HypothesisSchema = z.object({
  id: z.string(),
  /** The concrete event to look for, e.g. "a developer buys a building plot". */
  event: z.string(),
  /** Event → … → tender, one link per item. */
  chain: z.array(z.string()),
  /** Who would publish the tender. */
  buyers: z.array(z.string()),
  /** What the tender would buy. */
  products: z.array(z.string()),
  cpv: z.array(z.string()),
  /** Expected months from X to the tender. */
  leadMonths: z.object({ min: z.number(), max: z.number() }),
  /** Instructions for the Researcher: what to find, where, what to exclude. */
  brief: z.string(),
  /** Web search queries. */
  queries: z.array(z.string()),
  /** The Generator's confidence before any research, 0–1. */
  prior: z.number(),
  ts: timestamp,
});
export type Hypothesis = z.infer<typeof HypothesisSchema>;

/** A dated public event X, published before C. */
export const SignalSchema = z.object({
  id: z.string(),
  hypothesisId: z.string(),
  /** x: when the source published it. */
  date: isoDate,
  title: z.string(),
  url: z.string(),
  /** A sentence copied from the source. */
  quote: z.string(),
  /** The company or public body behind the event. */
  company: z.string(),
  place: z.string(),
});
export type Signal = z.infer<typeof SignalSchema>;

/** 2 · Researcher: what the web search found for one hypothesis. */
export const ResearchSchema = z.object({
  hypothesisId: z.string(),
  /** Confidence after the search, 0–1. */
  confidence: z.number(),
  /** confidence ≥ the keep threshold and at least one signal. */
  kept: z.boolean(),
  reason: z.string(),
  signals: z.array(SignalSchema),
  /** Web searches used. */
  searches: z.number().int(),
  /** Signals dropped by code: no date, or dated on or after C. */
  dropped: z.number().int(),
  ts: timestamp,
});
export type Research = z.infer<typeof ResearchSchema>;

export const AdjustmentSchema = z.object({
  factor: z.string(),
  /** Negative = sooner. */
  days: z.number().int(),
});
export type Adjustment = z.infer<typeof AdjustmentSchema>;

/** 3 · Forecaster: the predicted tender Y′, frozen before validation. */
export const ForecastSchema = z.object({
  id: z.string(),
  signalId: z.string(),
  hypothesisId: z.string(),
  /** The organisation expected to publish the tender. */
  buyer: z.string(),
  /** What the tender is about. */
  tender: z.string(),
  cpv: z.array(z.string()),
  /** Words naming the project or site, frozen with Y′ to look for Y by. */
  keywords: z.array(z.string()).default([]),
  /** Where the project is, as the source names it. */
  place: z
    .object({
      /** Municipality or city. */
      city: z.string(),
      /** Street address, site or district, when the source names one. */
      address: z.string().nullable(),
      /** State, county or province, to tell same-named places apart. */
      region: z.string().nullable().default(null),
      /** ISO-2 country code. */
      country: z.string().nullable().default(null),
    })
    .nullable()
    .default(null),
  /** The kind of event X (milestone), which picks the delay. */
  kind: z.string().default('other'),
  /** x, copied from the signal. */
  signalDate: isoDate,
  /** Median delay from X to Y for this kind of event. */
  baseDelayDays: z.number().int(),
  /**
   * `stated`: the source names when it happens; `historical`: past cases;
   * `expert`: the milestone table fallback.
   */
  delaySource: z.enum(['stated', 'historical', 'expert']),
  /** Past cases behind the delay (0 for the expert table). */
  sample: z.number().int(),
  adjustments: z.array(AdjustmentSchema),
  /** Y′ = x + baseDelayDays + Σ adjustments. */
  date: isoDate,
  /** The prediction interval, inclusive. */
  from: isoDate,
  to: isoDate,
  confidence: z.number(),
  /** How the number was reached, in a sentence or two. */
  why: z.string(),
  /** When it was frozen. */
  ts: timestamp,
});
export type Forecast = z.infer<typeof ForecastSchema>;

export const VerdictSchema = z.enum([
  'hit',
  'early',
  'late',
  'no_match',
  'before_c',
  'not_due',
  'no_coverage',
]);
export type Verdict = z.infer<typeof VerdictSchema>;

/** A tender notice (dataset or TED). */
export const NoticeSchema = z.object({
  id: z.string(),
  /** competition: call for tenders; prior_info: the notice announcing one. */
  kind: z.enum(['competition', 'prior_info']).default('competition'),
  title: z.string(),
  buyer: z.string(),
  /** y: when it was published. */
  date: isoDate,
  url: z.string().nullable(),
  cpv: z.array(z.string()),
  /** The buyer's city (TED), if known. */
  city: z.string().nullable().default(null),
});
export type Notice = z.infer<typeof NoticeSchema>;

/** 4 · Validation: the real tender Y after C that matches Y′, if any. */
export const ValidationSchema = z.object({
  forecastId: z.string(),
  /**
   * hit: y in [from, to]; early/late: matched outside it; no_match: none
   * found; before_c: the whole interval ended before C, so the tender would
   * already have been public at C (not searched); not_due: the interval
   * starts after the day of the check, so it cannot be judged yet;
   * no_coverage: the project is in a country no tender source covers.
   */
  verdict: VerdictSchema,
  notice: NoticeSchema.nullable(),
  /** y − Y′ in days. */
  errorDays: z.number().int().nullable(),
  reason: z.string(),
  ts: timestamp,
});
export type Validation = z.infer<typeof ValidationSchema>;

export const GeoPrecisionSchema = z.enum([
  'address',
  'city',
  'region',
  'country',
]);
export type GeoPrecision = z.infer<typeof GeoPrecisionSchema>;

/**
 * 5 · Locate: where a forecast's project is on the map, geocoded from the
 * names in the run (OpenStreetMap Nominatim), never hard-coded.
 */
export const MapPlaceSchema = z.object({
  forecastId: z.string(),
  /** The text that was geocoded, e.g. "Pappilanmäki, Padasjoki". */
  query: z.string(),
  /** The place as OpenStreetMap names it, shortened. */
  label: z.string(),
  lat: z.number(),
  lon: z.number(),
  /** How exact the point is: the most specific name that was found. */
  precision: GeoPrecisionSchema,
  ts: timestamp,
});
export type MapPlace = z.infer<typeof MapPlaceSchema>;

/** `GET /api/runs/:id`: everything a run produced, saved as it goes. */
export const RunReportSchema = z.object({
  runId: z.string(),
  status: RunStatusSchema,
  input: RunInputSchema,
  startedAt: timestamp,
  finishedAt: timestamp.nullable(),
  hypotheses: z.array(HypothesisSchema),
  research: z.array(ResearchSchema),
  forecasts: z.array(ForecastSchema),
  validations: z.array(ValidationSchema),
  /** Map points of the forecasts (older runs have none). */
  places: z.array(MapPlaceSchema).default([]),
  /** OpenRouter cost in USD. */
  costUsd: z.number(),
  error: z.string().nullable(),
});
export type RunReport = z.infer<typeof RunReportSchema>;

/** The progress of one step, as shown in the live stream. */
export const StepUpdateSchema = z.object({
  step: RunStepSchema,
  status: StepStatusSchema,
  message: z.string(),
  ts: timestamp,
});
export type StepUpdate = z.infer<typeof StepUpdateSchema>;

/** The run as a whole, in the live stream. */
export const RunUpdateSchema = z.object({
  runId: z.string(),
  status: RunStatusSchema,
  costUsd: z.number(),
  error: z.string().nullable(),
});
export type RunUpdate = z.infer<typeof RunUpdateSchema>;

/**
 * The data parts of the AI SDK UI message stream of `POST /api/runs`
 * (`data-<key>`). Parts with the same id replace each other: steps use the
 * step name, records their own id (research and validation: the id of the
 * hypothesis or forecast they belong to).
 */
// A type alias, not an interface: the AI SDK needs it to be assignable to
// Record<string, unknown>.
export type RunDataParts = {
  run: RunUpdate;
  step: StepUpdate;
  hypothesis: Hypothesis;
  research: Research;
  forecast: Forecast;
  validation: Validation;
  place: MapPlace;
};

/**
 * A saved forecast: the whole chain copied from its run when it was saved,
 * so it can be shown without the run file.
 */
export const FavoriteSchema = z.object({
  /** `<runId>:<forecastId>` */
  id: z.string(),
  runId: z.string(),
  savedAt: timestamp,
  input: RunInputSchema,
  hypothesis: HypothesisSchema.nullable(),
  signal: SignalSchema.nullable(),
  forecast: ForecastSchema,
  validation: ValidationSchema.nullable(),
  place: MapPlaceSchema.nullable(),
});
export type Favorite = z.infer<typeof FavoriteSchema>;

/** Body of `POST /api/favorites`. */
export const AddFavoriteSchema = z.object({
  runId: z.string().min(1),
  forecastId: z.string().min(1),
});
export type AddFavorite = z.infer<typeof AddFavoriteSchema>;

/** `GET /api/favorites`, newest first. */
export const FavoritesResponseSchema = z.object({
  favorites: z.array(FavoriteSchema),
});
export type FavoritesResponse = z.infer<typeof FavoritesResponseSchema>;

/** Body of `POST /api/analysis`: one forecast of a saved run, for a business. */
export const DeepAnalysisRequestSchema = z.object({
  runId: z.string().min(1),
  forecastId: z.string().min(1),
  /** What the supplier sells, its capacity, regions and conditions. */
  profile: z.string().trim().min(10, 'Describe your business').max(3000),
});
export type DeepAnalysisRequest = z.infer<typeof DeepAnalysisRequestSchema>;

/** A stronger model's reading of one forecast for one business. */
export const DeepAnalysisSchema = z.object({
  forecastId: z.string(),
  model: z.string(),
  /** How well the expected tender fits the business. */
  fit: z.enum(['strong', 'possible', 'weak']),
  summary: z.string(),
  reasons: z.array(z.string()),
  risks: z.array(z.string()),
  actions: z.array(
    z.object({
      action: z.string(),
      /** By when (YYYY-MM-DD), if the timeline sets one. */
      by: isoDate.nullable(),
    }),
  ),
  /** What to find out before bidding. */
  questions: z.array(z.string()),
  ts: timestamp,
});
export type DeepAnalysis = z.infer<typeof DeepAnalysisSchema>;
