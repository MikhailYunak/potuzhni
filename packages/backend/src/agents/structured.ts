import { generateObject } from 'ai';
import type { z } from 'zod';
import type { RunBudget } from '../ai/budget.js';
import { getModel } from '../ai/model.js';

import type { AgentRole } from '../config/config.js';

export type RunAgent = (
  role: AgentRole,
  system: string,
  input: unknown,
  schema: z.ZodTypeAny,
) => Promise<unknown>;

export function createAgentRunner(budget: RunBudget): RunAgent {
  return async (role, system, input, schema) => {
    const result = await generateObject({
      model: getModel(role, budget),
      system,
      prompt: JSON.stringify(input),
      schema,
      maxRetries: 0,
      abortSignal: AbortSignal.timeout(90_000),
    });
    return result.object;
  };
}
