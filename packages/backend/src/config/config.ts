import './load-env.js';
import path from 'node:path';
import { z } from 'zod';
import { workspaceRoot } from './workspace.js';

// Every model, budget, limit and policy number of the Viran workflow, read once from
// `packages/backend/.env` and validated. `packages/backend/.env.example` lists every key. Nothing else in the code
// should read these variables from process.env.

/** Agent roles; each one gets its own model from .env. */
export const AGENT_ROLES = [
  'generator',
  'assessor',
  'scout',
  'collector',
  'playbook',
  'advocate',
  'skeptic',
  'judge',
] as const;
export type AgentRole = (typeof AGENT_ROLES)[number];

/**
 * Roles served by chat models (AI SDK, getModel). The `judge` is a decisions model
 * (typesafe/jev-*) that only works on the Decisions API: see ai/judge.ts.
 */
export type ChatRole = Exclude<AgentRole, 'judge'>;
export const CHAT_ROLES = AGENT_ROLES.filter(
  (role): role is ChatRole => role !== 'judge',
);

const DEV_MODEL = 'openai/gpt-6-luna';

/** `KEY=` in .env means "not set", so the default applies. */
const blank = (value: unknown) =>
  typeof value === 'string' && value.trim() === '' ? undefined : value;
const optional = <T extends z.ZodTypeAny>(schema: T) =>
  z.preprocess(blank, schema.optional());
const withDefault = <T extends z.ZodTypeAny>(schema: T, value: z.input<T>) =>
  z.preprocess(blank, schema.default(value));

const secret = z.string().trim();
const modelId = z
  .string()
  .trim()
  .regex(/^[\w.-]+\/[\w.:-]+$/, 'Use an OpenRouter model id like vendor/model');
const usd = z.coerce.number().positive();
const count = z.coerce.number().int().positive();
const days = z.coerce.number().int().min(0);
const share = z.coerce.number().min(0).max(1);
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD');

const envSchema = z
  .object({
    OPENROUTER_API_KEY: optional(secret),
    /** Old name of the OpenRouter key, still accepted. */
    OPEN_ROUTER: optional(secret),
    BRAVE_API_KEY: optional(secret),
    SERPAPI_API_KEY: optional(secret),
    HF_TOKEN: optional(secret),

    VIRAN_GENERATOR_MODEL: withDefault(modelId, DEV_MODEL),
    VIRAN_ASSESSOR_MODEL: withDefault(modelId, DEV_MODEL),
    VIRAN_SCOUT_MODEL: withDefault(modelId, DEV_MODEL),
    VIRAN_COLLECTOR_MODEL: withDefault(modelId, DEV_MODEL),
    VIRAN_PLAYBOOK_MODEL: withDefault(modelId, DEV_MODEL),
    VIRAN_ADVOCATE_MODEL: withDefault(modelId, DEV_MODEL),
    VIRAN_SKEPTIC_MODEL: withDefault(modelId, DEV_MODEL),
    OPENROUTER_JEV_MODEL: withDefault(modelId, 'typesafe/jev-1.14'),

    VIRAN_RUN_BUDGET_USD: withDefault(usd, 0.5),
    VIRAN_TOTAL_BUDGET_USD: withDefault(usd, 30),

    VIRAN_MAX_ANGLES: withDefault(count, 5),
    VIRAN_MAX_SEARCHES: withDefault(count, 30),
    VIRAN_MAX_FETCHES: withDefault(count, 80),
    VIRAN_GATE1_MAX_ROUNDS: withDefault(count, 3),
    VIRAN_GATE2_MAX_ROUNDS: withDefault(count, 5),

    VIRAN_POLICY_MIN_CONFIDENCE: withDefault(share, 0.6),
    VIRAN_POLICY_MIN_PRECISION: withDefault(share, 0.3),
    VIRAN_POLICY_MIN_LEAD_DAYS: withDefault(days, 60),
    VIRAN_POLICY_MIN_CASES: withDefault(count, 2),

    VIRAN_BACKTEST_FROM: withDefault(day, '2026-07-01'),
    VIRAN_BACKTEST_TO: withDefault(day, '2026-11-30'),

    VIRAN_STATE_DIR: withDefault(z.string().trim(), 'data/viran'),
  })
  .refine((env) => env.VIRAN_BACKTEST_FROM < env.VIRAN_BACKTEST_TO, {
    message: 'VIRAN_BACKTEST_FROM must be before VIRAN_BACKTEST_TO',
    path: ['VIRAN_BACKTEST_FROM'],
  })
  .refine((env) => env.VIRAN_RUN_BUDGET_USD <= env.VIRAN_TOTAL_BUDGET_USD, {
    message: 'VIRAN_RUN_BUDGET_USD cannot exceed VIRAN_TOTAL_BUDGET_USD',
    path: ['VIRAN_RUN_BUDGET_USD'],
  });

function parseEnv(source: NodeJS.ProcessEnv) {
  const parsed = envSchema.safeParse(source);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `  ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    throw new Error(`Invalid Viran settings in .env:\n${issues}`);
  }
  return parsed.data;
}

/** Builds the typed config from environment variables (exported for tests). */
export function buildConfig(source: NodeJS.ProcessEnv = process.env) {
  const env = parseEnv(source);
  const stateDir = path.resolve(workspaceRoot, env.VIRAN_STATE_DIR);

  return {
    keys: {
      openrouter: env.OPENROUTER_API_KEY ?? env.OPEN_ROUTER,
      brave: env.BRAVE_API_KEY,
      serpapi: env.SERPAPI_API_KEY,
      hf: env.HF_TOKEN,
    },
    models: {
      generator: env.VIRAN_GENERATOR_MODEL,
      assessor: env.VIRAN_ASSESSOR_MODEL,
      scout: env.VIRAN_SCOUT_MODEL,
      collector: env.VIRAN_COLLECTOR_MODEL,
      playbook: env.VIRAN_PLAYBOOK_MODEL,
      advocate: env.VIRAN_ADVOCATE_MODEL,
      skeptic: env.VIRAN_SKEPTIC_MODEL,
      judge: env.OPENROUTER_JEV_MODEL,
    } satisfies Record<AgentRole, string>,
    budget: {
      /** One run stops (and saves its state) once it has spent this much. */
      runUsd: env.VIRAN_RUN_BUDGET_USD,
      /** All runs together, tracked in `<stateDir>/spend.json`. */
      totalUsd: env.VIRAN_TOTAL_BUDGET_USD,
    },
    limits: {
      angles: env.VIRAN_MAX_ANGLES,
      searches: env.VIRAN_MAX_SEARCHES,
      fetches: env.VIRAN_MAX_FETCHES,
      gate1Rounds: env.VIRAN_GATE1_MAX_ROUNDS,
      gate2Rounds: env.VIRAN_GATE2_MAX_ROUNDS,
    },
    /** The written policy Advocate and Skeptic decide by; code checks each decision against it. */
    policy: {
      minConfidence: env.VIRAN_POLICY_MIN_CONFIDENCE,
      minPrecision: env.VIRAN_POLICY_MIN_PRECISION,
      minLeadDays: env.VIRAN_POLICY_MIN_LEAD_DAYS,
      minCases: env.VIRAN_POLICY_MIN_CASES,
    },
    /** Real `competition` notices in this window are the backtest targets. */
    backtest: { from: env.VIRAN_BACKTEST_FROM, to: env.VIRAN_BACKTEST_TO },
    paths: {
      stateDir,
      runsDir: path.join(stateDir, 'runs'),
      spendFile: path.join(stateDir, 'spend.json'),
      obsidianDir: path.join(workspaceRoot, 'obsidian'),
    },
  };
}

export type ViranConfig = ReturnType<typeof buildConfig>;
export type Policy = ViranConfig['policy'];

export const config: ViranConfig = buildConfig();

const KEY_NAMES = {
  openrouter: 'OPENROUTER_API_KEY',
  brave: 'BRAVE_API_KEY',
  serpapi: 'SERPAPI_API_KEY',
  hf: 'HF_TOKEN',
} as const satisfies Record<keyof ViranConfig['keys'], string>;

/** An API key that must be set; throws a message naming the .env key otherwise. */
export function requireKey(name: keyof ViranConfig['keys']): string {
  const value = config.keys[name];
  if (!value) {
    throw new Error(
      `${KEY_NAMES[name]} is not set. Add it to packages/backend/.env (see .env.example).`,
    );
  }
  return value;
}

/** The policy as plain text, for agent prompts and the report. */
export function describePolicy(policy: Policy = config.policy): string {
  return [
    'Decision policy:',
    `- angle confidence >= ${policy.minConfidence}`,
    `- backtest precision >= ${policy.minPrecision}`,
    `- median lead time >= ${policy.minLeadDays} days`,
    `- at least ${policy.minCases} confirmed signal -> tender cases`,
    'Cite the actual numbers. A verdict that breaks a rule must name the rule and give',
    'an explicit reason; the report marks it as an override.',
  ].join('\n');
}

/** Settings that are valid but worth a look, e.g. a debate between one model and itself. */
export function configWarnings(cfg: ViranConfig = config): string[] {
  const warnings: string[] = [];
  if (cfg.models.advocate === cfg.models.skeptic) {
    warnings.push(
      `Advocate and Skeptic use the same model (${cfg.models.advocate}): they will tend to agree. Fine for debugging only.`,
    );
  }
  if (!cfg.keys.openrouter)
    warnings.push('OPENROUTER_API_KEY is not set: agents cannot run.');
  if (!cfg.keys.brave && !cfg.keys.serpapi) {
    warnings.push(
      'Neither BRAVE_API_KEY nor SERPAPI_API_KEY is set: Source Scout cannot search the web.',
    );
  }
  return warnings;
}
