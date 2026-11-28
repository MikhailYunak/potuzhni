// Prints the resolved Viran config (secrets masked) and its warnings.
// With --ping, also sends one tiny prompt per distinct model through a RunBudget
// (chat models via the AI SDK, the judge via the Decisions API),
// to check the keys, the model ids and that OpenRouter reports a cost.
//   pnpm nx run backend:config-try --outputStyle=stream
//   pnpm nx run backend:config-try --outputStyle=stream -- --ping
import '../config/load-env.js';
import { generateText } from 'ai';
import { RunBudget } from '../ai/budget.js';
import { judge } from '../ai/judge.js';
import { getModel } from '../ai/model.js';
import {
  AGENT_ROLES,
  CHAT_ROLES,
  type ChatRole,
  config,
  configWarnings,
  describePolicy,
} from '../config/config.js';

const mask = (value: string | undefined) =>
  value ? `set (${value.slice(0, 4)}…, ${value.length} chars)` : 'not set';

console.log('Keys:');
for (const [name, value] of Object.entries(config.keys)) {
  console.log(`  ${name.padEnd(10)} ${mask(value)}`);
}
console.log('\nModels:');
for (const role of AGENT_ROLES) {
  console.log(`  ${role.padEnd(10)} ${config.models[role]}`);
}
console.log('\nBudget:', config.budget);
console.log('Limits:', config.limits);
console.log('Backtest:', config.backtest);
console.log('Paths:', config.paths);
console.log(`\n${describePolicy()}`);

const warnings = configWarnings();
console.log(
  warnings.length
    ? `\nWarnings:\n${warnings.map((w) => `  - ${w}`).join('\n')}`
    : '\nNo warnings.',
);

if (process.argv.includes('--ping')) {
  const budget = new RunBudget();
  // One call per distinct chat model id, under the first role that uses it.
  const seen = new Map<string, ChatRole>();
  for (const role of CHAT_ROLES) {
    if (!seen.has(config.models[role])) seen.set(config.models[role], role);
  }
  console.log('\nPing:');
  for (const [modelId, role] of seen) {
    try {
      const { text } = await generateText({
        model: getModel(role, budget),
        prompt: 'Reply with the single word: ok',
        maxOutputTokens: 16,
      });
      console.log(`  ${modelId.padEnd(32)} -> ${JSON.stringify(text.trim())}`);
    } catch (error) {
      console.log(
        `  ${modelId.padEnd(32)} FAILED: ${(error as Error).message}`,
      );
    }
  }
  // The judge is a decisions model: one yes/no question through the Decisions API.
  try {
    const { answers } = await judge(
      { claim: 'Water is wet.' },
      { true_claim: { type: 'noul', instructions: 'Is the claim true?' } },
      budget,
    );
    console.log(
      `  ${config.models.judge.padEnd(32)} -> ${JSON.stringify(answers.true_claim)}`,
    );
  } catch (error) {
    console.log(
      `  ${config.models.judge.padEnd(32)} FAILED: ${(error as Error).message}`,
    );
  }
  const calls = budget.snapshot().calls;
  console.log(
    `\nCost: $${budget.spentUsd.toFixed(6)} over ${calls.length} calls`,
    calls.some((c) => c.costUsd === 0)
      ? '(some calls reported no cost: check usage accounting)'
      : '',
  );
}
