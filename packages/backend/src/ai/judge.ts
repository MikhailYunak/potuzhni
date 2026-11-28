import {
  type DecisionQuestion,
  type DecisionResult,
  submitDecision,
} from '../clients/openrouter/decisions.js';
import { config, requireKey } from '../config/config.js';
import type { RunBudget } from './budget.js';

/**
 * Asks the judge model (OPENROUTER_JEV_MODEL) typed questions about `state`.
 * Goes through the run budget like every LLM call: refused once the budget is used
 * up, and its cost is recorded under the `judge` role.
 */
export async function judge<K extends string>(
  state: string | Record<string, unknown> | unknown[],
  questions: Record<K, DecisionQuestion>,
  budget?: RunBudget,
): Promise<DecisionResult<K>> {
  budget?.assertCanCall();
  const modelId = config.models.judge;
  const result = await submitDecision({
    apiKey: requireKey('openrouter'),
    model: modelId,
    state,
    questions,
  });
  budget?.recordCost('judge', modelId, {
    inputTokens: result.usage?.input_tokens ?? 0,
    outputTokens: result.usage?.output_tokens ?? 0,
    costUsd: result.usage?.cost ?? 0,
  });
  return result;
}
