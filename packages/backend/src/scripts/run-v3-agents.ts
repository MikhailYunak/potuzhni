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
  type AgentPlan,
  agentInputSchema,
  agentPlanSchema,
  calibrationSchema,
  type SearchExport,
  searchExportSchema,
} from '../agents/contracts.js';
import { generatePlan } from '../agents/generator.js';
import { readAgentHistory } from '../agents/history.js';
import { runPlanSearches } from '../agents/search-handoff.js';
import { createAgentRunner } from '../agents/structured.js';
import { collectCandidates, reviewAndForecast } from '../agents/workflow.js';
import { RunBudget } from '../ai/budget.js';
import { BUDGET_ROLES, config } from '../config/config.js';

const budgetSchema = z.object({
  spentUsd: z.number().nonnegative(),
  calls: z.array(
    z.object({
      role: z.enum(BUDGET_ROLES),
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
const SEARCH_EXPORTS = 'search-exports.json';
const SEARCH_STATE = 'search-state.json';
const searchStateSchema = z.object({
  unfinished: z.record(z.string()).default({}),
  runs: z.array(z.unknown()).default([]),
});

async function readJson(file: string): Promise<unknown> {
  return JSON.parse(await readFile(file, 'utf8')) as unknown;
}

/** Reads a JSON file, or returns `fallback` when it does not exist. */
async function readJsonOr<T>(file: string, fallback: T): Promise<unknown> {
  return readJson(file).catch((error: NodeJS.ErrnoException) => {
    if (error.code !== 'ENOENT') throw error;
    return fallback;
  });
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

/** Runs `work` while holding `<dir>/<name>`; a second process fails instead of racing. */
async function withLock<T>(
  dir: string,
  name: string,
  work: () => Promise<T>,
): Promise<T> {
  const lockPath = path.join(dir, name);
  const lock = await open(lockPath, 'wx', 0o600);
  try {
    return await work();
  } finally {
    await lock.close();
    await unlink(lockPath);
  }
}

async function frozenExists(dir: string): Promise<boolean> {
  return readFile(path.join(dir, 'frozen-forecasts.json')).then(
    () => true,
    (error: NodeJS.ErrnoException) => {
      if (error.code !== 'ENOENT') throw error;
      return false;
    },
  );
}

async function loadRun(arg: string) {
  const id = z.string().uuid().parse(arg);
  const dir = path.join(config.paths.runsDir, id);
  const saved = savedPlanSchema.parse(
    await readJson(path.join(dir, 'plan.json')),
  );
  const budget = RunBudget.restore(
    budgetSchema.parse(
      await readJsonOr(path.join(dir, 'budget.json'), saved.budget),
    ),
  );
  return { id, dir, plan: saved.plan, budget };
}

const help = `V3 agents
  generate INPUT.json
  search RUN_ID      route B: search every approved hypothesis, write ${SEARCH_EXPORTS}
  review RUN_ID [SEARCH_EXPORTS.json|-] [CALIBRATIONS.json]
                     route B reads the run's ${SEARCH_EXPORTS} when no file is given
  run INPUT.json     generate, search (route B) and review in one go
  Files are stored in VIRAN_STATE_DIR/runs/RUN_ID.`;

async function generate(inputPath: string) {
  const input = agentInputSchema.parse(await readJson(inputPath));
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
  return { id, dir, plan };
}

/** Route B: runs the search tool for each approved hypothesis without a handoff. */
async function search(arg: string) {
  const { id, dir, plan, budget } = await loadRun(arg);
  if (plan.input.route !== 'B')
    throw new Error('Only route B runs search the web.');
  return withLock(dir, 'search.lock', async () => {
    if (await frozenExists(dir))
      throw new Error('This run already has frozen forecasts.');
    const existing = z
      .array(searchExportSchema)
      .parse(await readJsonOr(path.join(dir, SEARCH_EXPORTS), []));
    const state = searchStateSchema.parse(
      await readJsonOr(path.join(dir, SEARCH_STATE), {}),
    );
    try {
      const result = await runPlanSearches(plan, {
        budget,
        folder: path.join(dir, 'search'),
        existing,
        unfinished: state.unfinished,
      });
      await saveOnce(dir, SEARCH_EXPORTS, result.exports, true);
      await saveOnce(
        dir,
        SEARCH_STATE,
        {
          unfinished: result.unfinished,
          runs: [...state.runs, ...result.runs],
          updatedAt: new Date().toISOString(),
        },
        true,
      );
      return { id, directory: dir, ...result };
    } finally {
      await saveOnce(dir, 'budget.json', budget.snapshot(), true);
    }
  });
}

async function review(
  arg: string,
  evidencePath?: string,
  calibrationPath?: string,
) {
  const { id, dir, plan, budget } = await loadRun(arg);
  // Route B uses the run's own search handoff unless a file (or `-`) is given.
  const exportsPath =
    evidencePath ??
    (plan.input.route === 'B' ? path.join(dir, SEARCH_EXPORTS) : undefined);
  const evidence: SearchExport[] =
    exportsPath && exportsPath !== '-'
      ? z
          .array(searchExportSchema)
          .max(20)
          .parse(await readJson(exportsPath))
      : [];
  const calibration = calibrationPath
    ? z
        .array(calibrationSchema)
        .max(30)
        .parse(await readJson(calibrationPath))
    : [];
  collectCandidates(plan, evidence);
  const missing = plan.hypotheses.filter(
    (h) =>
      h.search.status === 'ready' &&
      !evidence.some((item) => item.hypothesisId === h.id),
  );
  if (missing.length) {
    throw new Error(
      `Missing completed search handoffs: ${missing.map((h) => h.id).join(', ')}. Run "search ${id}" again, or supply an empty evidence list for a completed search with no findings.`,
    );
  }

  // A fresh attempt archives citations before model calls. A frozen report is write-once.
  const attempt = path.join(dir, `attempt-${randomUUID()}`);
  await mkdir(attempt, { mode: 0o700 });
  await saveOnce(attempt, 'evidence.json', { evidence, calibration });
  return withLock(dir, 'review.lock', async () => {
    if (await frozenExists(dir))
      throw new Error('This run already has frozen forecasts.');
    try {
      const result = await reviewAndForecast(
        plan,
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
      return { id, directory: dir, ...result, costUsd: budget.spentUsd };
    } finally {
      await saveOnce(dir, 'budget.json', budget.snapshot(), true);
    }
  });
}

/** A short summary of a whole run for the terminal. */
function runSummary(
  plan: AgentPlan,
  searched: Awaited<ReturnType<typeof search>> | null,
  reviewed: Awaited<ReturnType<typeof review>> | null,
) {
  return {
    hypotheses: plan.hypotheses.map((h) => ({
      id: h.id,
      productId: h.productId,
      mechanism: h.mechanism,
      search: h.search.status,
      queries: h.publicSearch?.queries ?? [],
    })),
    searches: searched?.runs ?? [],
    unfinishedSearches: searched?.unfinished ?? {},
    stoppedBy: searched?.stoppedBy ?? null,
    reviews: reviewed?.reviews ?? [],
    forecasts: reviewed?.forecasts ?? [],
    abstentions: reviewed?.abstentions ?? [],
    costUsd: reviewed?.costUsd ?? null,
  };
}

async function main(): Promise<void> {
  const [command, arg, evidencePath, calibrationPath, ...extra] =
    process.argv.slice(2);
  if (command === '--help' || !command) {
    console.log(help);
    return;
  }
  if (command === 'generate' && arg && !evidencePath) {
    const { id, dir, plan } = await generate(arg);
    console.log(
      JSON.stringify(
        { id, directory: dir, hypotheses: plan.hypotheses },
        null,
        2,
      ),
    );
    return;
  }
  if (command === 'search' && arg && !evidencePath) {
    const { exports, ...result } = await search(arg);
    console.log(JSON.stringify(result, null, 2));
    return;
  }
  if (command === 'review' && arg && !extra.length) {
    console.log(
      JSON.stringify(await review(arg, evidencePath, calibrationPath), null, 2),
    );
    return;
  }
  if (command === 'run' && arg && !evidencePath) {
    const { id, dir, plan } = await generate(arg);
    const searched = plan.input.route === 'B' ? await search(id) : null;
    const pending =
      searched &&
      (searched.stoppedBy || Object.keys(searched.unfinished).length);
    const reviewed = pending ? null : await review(id);
    console.log(
      JSON.stringify(
        {
          id,
          directory: dir,
          ...runSummary(plan, searched, reviewed),
          next: pending
            ? `Some searches did not complete. Run "search ${id}" again, then "review ${id}".`
            : null,
        },
        null,
        2,
      ),
    );
    return;
  }
  throw new Error(help);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
