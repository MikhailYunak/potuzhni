import './env.js';
import path from 'node:path';
import { z } from 'zod';
import { workspaceRoot } from '../paths.js';

// Every setting of the pipeline, read once from the environment. The names and
// defaults are listed in the repository root .env.example.

const DEFAULT_MODEL = 'anthropic/claude-haiku-5.5';

const int = (fallback: number) =>
  z.coerce.number().int().positive().default(fallback);
const share = (fallback: number) =>
  z.coerce.number().min(0).max(1).default(fallback);
const text = (fallback: string) =>
  z
    .string()
    .trim()
    .transform((v) => v || fallback)
    .default(fallback);

const EnvSchema = z.object({
  OPENROUTER_API_KEY: z.string().trim().optional(),
  /** Older name of OPENROUTER_API_KEY, still in some .env files. */
  OPEN_ROUTER: z.string().trim().optional(),
  SERPAPI_API_KEY: z.string().trim().optional(),
  /** Older name of SERPAPI_API_KEY. */
  SERPAPI: z.string().trim().optional(),

  POTUZHNI_GENERATOR_MODEL: text(DEFAULT_MODEL),
  POTUZHNI_RESEARCHER_MODEL: text(DEFAULT_MODEL),
  POTUZHNI_FORECASTER_MODEL: text(DEFAULT_MODEL),
  POTUZHNI_VALIDATOR_MODEL: text(DEFAULT_MODEL),
  POTUZHNI_ANALYST_MODEL: text(DEFAULT_MODEL),
  /** The stronger model for a deep analysis of one forecast. */
  POTUZHNI_DEEP_MODEL: text('anthropic/claude-sonnet-5.5'),

  POTUZHNI_HYPOTHESES: int(20),
  POTUZHNI_RESEARCHED: int(8),
  POTUZHNI_QUERIES_PER_HYPOTHESIS: int(2),
  POTUZHNI_MAX_SEARCHES_PER_RUN: int(20),
  POTUZHNI_MAX_PAGES_PER_HYPOTHESIS: int(3),
  POTUZHNI_KEEP_THRESHOLD: share(0.5),
  POTUZHNI_MIN_LEAD_MONTHS: int(2),
  POTUZHNI_MAX_LEAD_MONTHS: int(12),
  POTUZHNI_SIGNAL_WINDOW_MONTHS: int(6),
  POTUZHNI_MIN_SAMPLE: int(3),
  POTUZHNI_CONCURRENCY: int(4),

  POTUZHNI_DATA_DIR: text('data/potuzhni'),
});

const env = EnvSchema.parse(process.env);

export type AgentRole =
  | 'generator'
  | 'researcher'
  | 'forecaster'
  | 'validator'
  | 'analyst'
  | 'deep';

const dataDir = path.resolve(workspaceRoot, env.POTUZHNI_DATA_DIR);

export const config = {
  models: {
    generator: env.POTUZHNI_GENERATOR_MODEL,
    researcher: env.POTUZHNI_RESEARCHER_MODEL,
    forecaster: env.POTUZHNI_FORECASTER_MODEL,
    validator: env.POTUZHNI_VALIDATOR_MODEL,
    analyst: env.POTUZHNI_ANALYST_MODEL,
    deep: env.POTUZHNI_DEEP_MODEL,
  } satisfies Record<AgentRole, string>,
  limits: {
    /** Hypotheses the Generator writes. */
    hypotheses: env.POTUZHNI_HYPOTHESES,
    /** Of those, how many the Researcher checks (highest prior first). */
    researched: env.POTUZHNI_RESEARCHED,
    queriesPerHypothesis: env.POTUZHNI_QUERIES_PER_HYPOTHESIS,
    /** Hard cap of paid web searches in one run. */
    searchesPerRun: env.POTUZHNI_MAX_SEARCHES_PER_RUN,
    pagesPerHypothesis: env.POTUZHNI_MAX_PAGES_PER_HYPOTHESIS,
    /** Agent calls that may run at the same time. */
    concurrency: env.POTUZHNI_CONCURRENCY,
  },
  policy: {
    /** A researched hypothesis is kept when its confidence reaches this. */
    keepThreshold: env.POTUZHNI_KEEP_THRESHOLD,
    /** The forecast horizon: how long after X a tender Y may come. */
    minLeadMonths: env.POTUZHNI_MIN_LEAD_MONTHS,
    maxLeadMonths: env.POTUZHNI_MAX_LEAD_MONTHS,
    /** Signals X must be published in the months before C. */
    signalWindowMonths: env.POTUZHNI_SIGNAL_WINDOW_MONTHS,
    /** Past cases needed before a historical delay replaces the expert one. */
    minSample: env.POTUZHNI_MIN_SAMPLE,
  },
  paths: {
    dataDir,
    runsDir: path.join(dataDir, 'runs'),
    searchCacheDir: path.join(dataDir, 'cache', 'search'),
    pageCacheDir: path.join(dataDir, 'cache', 'pages'),
    tedCacheDir: path.join(dataDir, 'cache', 'ted'),
    geoCacheDir: path.join(dataDir, 'cache', 'geo'),
  },
};

export function requireOpenRouterKey(): string {
  const key = env.OPENROUTER_API_KEY || env.OPEN_ROUTER;
  if (!key) throw new Error('Set OPENROUTER_API_KEY in .env');
  return key;
}

export function requireSerpApiKey(): string {
  const key = env.SERPAPI_API_KEY || env.SERPAPI;
  if (!key) throw new Error('Set SERPAPI_API_KEY in .env');
  return key;
}
