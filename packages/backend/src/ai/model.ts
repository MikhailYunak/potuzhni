import { createOpenRouter } from '@openrouter/ai-sdk-provider';
import type { LanguageModel } from 'ai';

const openrouter = createOpenRouter({
  apiKey: process.env.OPEN_ROUTER,
});

export const model: LanguageModel = openrouter(
  process.env.OPENROUTER_MODEL ?? 'openai/gpt-oss-120b',
);
