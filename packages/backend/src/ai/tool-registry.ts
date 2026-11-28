import { type Tool, tool } from 'ai';
import { z } from 'zod';

// Maps the toolIds referenced by business-model steps to actual AI SDK tool
// implementations. Add a new entry here whenever a step needs a new tool.
export const toolRegistry: Record<string, Tool> = {
  getCompanySustainabilityScore: tool({
    description: "Look up a company's sustainability/ESG score by name.",
    inputSchema: z.object({
      companyName: z.string().describe('Name of the company'),
    }),
    execute: async ({ companyName }) => {
      // Mock data — replace with a real call (e.g. Upright Project API).
      return {
        companyName,
        score: 72,
        note: 'Mock data — swap this for a real API call.',
      };
    },
  }),
};

export function resolveTools(toolIds: string[] = []): Record<string, Tool> {
  const resolved: Record<string, Tool> = {};
  for (const id of toolIds) {
    const t = toolRegistry[id];
    if (!t) {
      throw new Error(`Unknown tool id "${id}"`);
    }
    resolved[id] = t;
  }
  return resolved;
}
