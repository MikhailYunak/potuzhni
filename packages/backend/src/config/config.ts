import './load-env.js';
import path from 'node:path';
import { z } from 'zod';
import { workspaceRoot } from './workspace.js';

/** Chat-model roles; `extractor` is the search tool's structured-output call. */
export const AGENT_ROLES = [
  'generator',
  'reviewer',
  'forecast',
  'extractor',
] as const;
export type AgentRole = (typeof AGENT_ROLES)[number];
/** Roles that spend budget: the chat roles plus the JEV decisions model. */
export const BUDGET_ROLES = [...AGENT_ROLES, 'judge'] as const;
export type BudgetRole = (typeof BUDGET_ROLES)[number];
export type SearchEngine = 'brave' | 'serpapi';

const defaultModel = 'openai/gpt-6-luna';
const blank = (value: unknown) =>
  typeof value === 'string' && value.trim() === '' ? undefined : value;
const optionalKey = z.preprocess(blank, z.string().trim().optional());
const withDefault = <T extends z.ZodTypeAny>(schema: T, value: z.input<T>) =>
  z.preprocess(blank, schema.default(value));

const modelId = z
  .string()
  .trim()
  .regex(/^[\w.-]+\/[\w.:-]+$/, 'Use an OpenRouter model id like vendor/model');
const model = withDefault(modelId, defaultModel);
const usd = z.coerce.number().finite().positive();
const envSchema = z
  .object({
    OPENROUTER_API_KEY: optionalKey,
    OPEN_ROUTER: optionalKey,
    VIRAN_GENERATOR_MODEL: model,
    VIRAN_REVIEWER_MODEL: model,
    VIRAN_FORECAST_MODEL: model,
    VIRAN_EXTRACTOR_MODEL: model,
    OPENROUTER_JEV_MODEL: withDefault(modelId, 'typesafe/jev-1.14'),
    BRAVE_API_KEY: optionalKey,
    SERPAPI_API_KEY: optionalKey,
    VIRAN_RUN_BUDGET_USD: withDefault(usd, 0.5),
    VIRAN_TOTAL_BUDGET_USD: withDefault(usd, 30),
    VIRAN_MAX_ANGLES: withDefault(z.coerce.number().int().min(1).max(20), 5),
    VIRAN_STATE_DIR: withDefault(z.string().trim(), 'data/viran'),
  })
  .refine((env) => env.VIRAN_RUN_BUDGET_USD <= env.VIRAN_TOTAL_BUDGET_USD, {
    message: 'VIRAN_RUN_BUDGET_USD cannot exceed VIRAN_TOTAL_BUDGET_USD',
    path: ['VIRAN_RUN_BUDGET_USD'],
  });

export function buildConfig(source: NodeJS.ProcessEnv = process.env) {
  const parsed = envSchema.safeParse(source);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map(({ path, message }) => `  ${path.join('.')}: ${message}`)
      .join('\n');
    throw new Error(`Invalid Viran settings in .env:\n${issues}`);
  }
  const env = parsed.data;
  const stateDir = path.resolve(workspaceRoot, env.VIRAN_STATE_DIR);
  return {
    openRouterKey: env.OPENROUTER_API_KEY ?? env.OPEN_ROUTER,
    models: {
      generator: env.VIRAN_GENERATOR_MODEL,
      reviewer: env.VIRAN_REVIEWER_MODEL,
      forecast: env.VIRAN_FORECAST_MODEL,
      extractor: env.VIRAN_EXTRACTOR_MODEL,
    } satisfies Record<AgentRole, string>,
    /** JEV decisions model (OpenRouter Decisions API, not a chat model). */
    judgeModel: env.OPENROUTER_JEV_MODEL,
    searchKeys: {
      brave: env.BRAVE_API_KEY,
      serpapi: env.SERPAPI_API_KEY,
    } satisfies Record<SearchEngine, string | undefined>,
    budget: {
      runUsd: env.VIRAN_RUN_BUDGET_USD,
      totalUsd: env.VIRAN_TOTAL_BUDGET_USD,
    },
    limits: { angles: env.VIRAN_MAX_ANGLES },
    paths: {
      runsDir: path.join(stateDir, 'runs'),
      spendFile: path.join(stateDir, 'spend.json'),
      /** Search tool runs: `<searchDir>/<runId>/report.json`, traces, Obsidian notes. */
      searchDir: path.join(stateDir, 'search'),
      /** Fetched page text, shared by search runs. */
      pageCacheDir: path.join(stateDir, 'page-cache'),
    },
  };
}

export const config = buildConfig();

export function requireOpenRouterKey(): string {
  if (!config.openRouterKey) {
    throw new Error(
      'OPENROUTER_API_KEY is not set. See packages/backend/.env.example.',
    );
  }
  return config.openRouterKey;
}
