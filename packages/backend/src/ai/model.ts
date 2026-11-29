import {
  createOpenRouter,
  type OpenRouterProvider,
} from '@openrouter/ai-sdk-provider';
import type { LanguageModel } from 'ai';
import {
  type AgentRole,
  config,
  requireOpenRouterKey,
} from '../config/config.js';

let provider: OpenRouterProvider | undefined;

/** Created on first use, so code that never calls a model needs no key. */
function openrouter(): OpenRouterProvider {
  provider ??= createOpenRouter({ apiKey: requireOpenRouterKey() });
  return provider;
}

/**
 * The model of an agent role, as set in .env (POTUZHNI_<ROLE>_MODEL).
 * Usage accounting is on, so every response carries its cost.
 */
export function getModel(role: AgentRole): LanguageModel {
  return openrouter().chat(config.models[role], { usage: { include: true } });
}

interface WithProviderMetadata {
  providerMetadata?: Record<string, Record<string, unknown> | undefined>;
}

/** The USD cost OpenRouter reported for a result's steps (0 when unknown). */
export function costOf(result: {
  steps?: readonly WithProviderMetadata[];
}): number {
  let total = 0;
  for (const step of result.steps ?? []) {
    const usage = step.providerMetadata?.openrouter?.usage as
      | { cost?: number }
      | undefined;
    total += usage?.cost ?? 0;
  }
  return total;
}
