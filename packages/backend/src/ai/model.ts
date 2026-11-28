import {
  createOpenRouter,
  type OpenRouterProvider,
} from '@openrouter/ai-sdk-provider';
import { type LanguageModel, wrapLanguageModel } from 'ai';
import { type ChatRole, config, requireKey } from '../config/config.js';
import type { RunBudget } from './budget.js';

let provider: OpenRouterProvider | undefined;

/** Created on first use, so code that never calls an LLM does not need the key. */
function openrouter(): OpenRouterProvider {
  provider ??= createOpenRouter({ apiKey: requireKey('openrouter') });
  return provider;
}

/**
 * The model for an agent role, as set in .env (VIRAN_<ROLE>_MODEL, OPENROUTER_JEV_MODEL).
 * OpenRouter usage accounting is on, so every response carries its cost.
 * Inside a workflow run always pass the run's budget: calls are then refused once the
 * budget is used up, and their cost is recorded.
 */
export function getModel(role: ChatRole, budget?: RunBudget): LanguageModel {
  const modelId = config.models[role];
  const model = openrouter()(modelId, { usage: { include: true } });
  if (!budget) {
    return model;
  }
  return wrapLanguageModel({
    model,
    middleware: budget.middleware(role, modelId),
  });
}
