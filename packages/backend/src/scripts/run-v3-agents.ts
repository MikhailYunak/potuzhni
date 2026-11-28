import { randomUUID } from 'node:crypto';
import {
  link,
  mkdir,
  open,
  readFile,
  rename,
  unlink,
  writeFile,
} from 'node:fs/promises';
import path from 'node:path';
import { z } from 'zod';
import {
  agentInputSchema,
  agentPlanSchema,
  calibrationSchema,
  searchExportSchema,
} from '../agents/contracts.js';
import { generatePlan } from '../agents/generator.js';
import { readAgentHistory } from '../agents/history.js';
import { createAgentRunner } from '../agents/structured.js';
import { collectCandidates, reviewAndForecast } from '../agents/workflow.js';
import { RunBudget } from '../ai/budget.js';
import { AGENT_ROLES, config } from '../config/config.js';

const budgetSchema = z.object({
  spentUsd: z.number().nonnegative(),
  calls: z.array(
    z.object({
      role: z.enum(AGENT_ROLES),
      modelId: z.string(),
      inputTokens: z.number(),
      outputTokens: z.number(),
      costUsd: z.number(),
      at: z.string(),
    }),
  ),
});
const savedPlanSchema = z.object({
  plan: agentPlanSchema,
  budget: budgetSchema,
});

async function readJson(file: string): Promise<unknown> {
  return JSON.parse(await readFile(file, 'utf8')) as unknown;
}

/** Publish a complete file once. An existing forecast can never be replaced. */
async function saveOnce(
  dir: string,
  name: string,
  value: unknown,
  replace = false,
): Promise<void> {
  const temp = path.join(dir, `.${randomUUID()}.tmp`);
  await writeFile(temp, `${JSON.stringify(value, null, 2)}\n`, {
    mode: 0o600,
    flag: 'wx',
  });
  try {
    const destination = path.join(dir, name);
    if (replace) await rename(temp, destination);
    else await link(temp, destination);
  } finally {
    await unlink(temp).catch((error: NodeJS.ErrnoException) => {
      if (error.code !== 'ENOENT') throw error;
    });
  }
}

const help = `V3 agents
  generate INPUT.json
  review RUN_ID [SEARCH_EXPORTS.json|-] [CALIBRATIONS.json]
  Files are stored in VIRAN_STATE_DIR/runs. Search runs outside this command.`;

async function main(): Promise<void> {
  const [command, arg, evidencePath, calibrationPath, ...extra] =
    process.argv.slice(2);
  if (command === '--help' || !command) {
    console.log(help);
    return;
  }
  if (command === 'generate' && arg && !evidencePath) {
    const input = agentInputSchema.parse(await readJson(arg));
    const budget = new RunBudget();
    const plan = await generatePlan(
      input,
      await readAgentHistory(input),
      createAgentRunner(budget),
    );
    const id = randomUUID();
    const dir = path.join(config.paths.runsDir, id);
    await mkdir(dir, { recursive: true, mode: 0o700 });
    await saveOnce(dir, 'plan.json', { plan, budget: budget.snapshot() });
    console.log(
      JSON.stringify(
        { id, directory: dir, hypotheses: plan.hypotheses },
        null,
        2,
      ),
    );
    return;
  }
  if (command === 'review' && arg && !extra.length) {
    const id = z.string().uuid().parse(arg);
    const dir = path.join(config.paths.runsDir, id);
    const saved = savedPlanSchema.parse(
      await readJson(path.join(dir, 'plan.json')),
    );
    const evidence =
      evidencePath && evidencePath !== '-'
        ? z
            .array(searchExportSchema)
            .max(20)
            .parse(await readJson(evidencePath))
        : [];
    const calibration = calibrationPath
      ? z
          .array(calibrationSchema)
          .max(30)
          .parse(await readJson(calibrationPath))
      : [];
    collectCandidates(saved.plan, evidence);
    const missing = saved.plan.hypotheses.filter(
      (h) =>
        h.search.status === 'ready' &&
        !evidence.some((item) => item.hypothesisId === h.id),
    );
    if (missing.length) {
      throw new Error(
        `Missing completed search handoffs: ${missing.map((h) => h.id).join(', ')}. Supply an empty evidence list for a completed search with no findings.`,
      );
    }

    // A fresh attempt archives citations before model calls. A frozen report is write-once.
    const attempt = path.join(dir, `attempt-${randomUUID()}`);
    await mkdir(attempt, { mode: 0o700 });
    await saveOnce(attempt, 'evidence.json', { evidence, calibration });
    const lockPath = path.join(dir, 'review.lock');
    const lock = await open(lockPath, 'wx', 0o600);
    try {
      const frozen = await readFile(
        path.join(dir, 'frozen-forecasts.json'),
      ).then(
        () => true,
        (error: NodeJS.ErrnoException) => {
          if (error.code !== 'ENOENT') throw error;
          return false;
        },
      );
      if (frozen) throw new Error('This run already has frozen forecasts.');
      const latest = await readJson(path.join(dir, 'budget.json')).catch(
        (error: NodeJS.ErrnoException) => {
          if (error.code !== 'ENOENT') throw error;
          return saved.budget;
        },
      );
      const budget = RunBudget.restore(budgetSchema.parse(latest));
      try {
        const result = await reviewAndForecast(
          saved.plan,
          evidence,
          calibration,
          createAgentRunner(budget),
        );
        await saveOnce(dir, 'frozen-forecasts.json', {
          ...result,
          id,
          frozenAt: new Date().toISOString(),
          evidenceArchive: path.basename(attempt),
          models: {
            reviewer: config.models.reviewer,
            forecast: config.models.forecast,
          },
          budget: budget.snapshot(),
        });
        console.log(JSON.stringify({ id, directory: dir, ...result }, null, 2));
      } finally {
        await saveOnce(dir, 'budget.json', budget.snapshot(), true);
      }
    } finally {
      await lock.close();
      await unlink(lockPath);
    }
    return;
  }
  throw new Error(help);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
