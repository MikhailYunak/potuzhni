import { generateText } from 'ai';
import { RunBudget } from '../ai/budget.js';
import { getModel } from '../ai/model.js';
import { AGENT_ROLES, config } from '../config/config.js';

console.log('OpenRouter key:', config.openRouterKey ? 'set' : 'not set');
console.log('Models:', { ...config.models, judge: config.judgeModel });
console.log(
  'Search keys:',
  Object.fromEntries(
    Object.entries(config.searchKeys).map(([k, v]) => [
      k,
      v ? 'set' : 'not set',
    ]),
  ),
);
console.log('Budget:', config.budget);
console.log('Limits:', config.limits);
console.log('Paths:', config.paths);

if (process.argv.includes('--ping')) {
  const budget = new RunBudget();
  const checked = new Set<string>();
  for (const role of AGENT_ROLES) {
    const model = config.models[role];
    if (checked.has(model)) continue;
    checked.add(model);
    try {
      const { text } = await generateText({
        model: getModel(role, budget),
        prompt: 'Reply with the single word: ok',
        maxOutputTokens: 16,
        maxRetries: 0,
      });
      console.log(`${model}: ${text.trim() === 'ok' ? 'OK' : 'responded'}`);
    } catch {
      console.error(`${model}: ping failed`);
      process.exitCode = 1;
    }
  }
}
