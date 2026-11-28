import { createOpenRouter } from '@openrouter/ai-sdk-provider';
import type { LanguageModel } from 'ai';

const openrouter = createOpenRouter({
  apiKey: process.env.OPEN_ROUTER,
});

/** Model used when an agent does not ask for a specific one. */
export const DEFAULT_MODEL_ID =
  process.env.OPENROUTER_MODEL ?? 'openai/gpt-oss-120b';

/** An OpenRouter model by id, e.g. `getModel('anthropic/claude-sonnet-4.5')`. */
export function getModel(modelId: string = DEFAULT_MODEL_ID): LanguageModel {
  return openrouter(modelId);
}
