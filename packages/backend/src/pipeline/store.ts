import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { type RunReport, RunReportSchema } from '@org/contracts';
import { config } from '../config/config.js';

// Each run is one JSON file in data/potuzhni/runs, rewritten after every step.

const RUN_ID = /^run-[a-z0-9-]+$/;

const fileOf = (runId: string) => {
  if (!RUN_ID.test(runId)) throw new Error('Invalid run id');
  return path.join(config.paths.runsDir, `${runId}.json`);
};

export async function saveReport(report: RunReport): Promise<void> {
  const file = fileOf(report.runId);
  await mkdir(path.dirname(file), { recursive: true });
  const tmp = `${file}.tmp`;
  await writeFile(tmp, JSON.stringify(report, null, 2));
  await rename(tmp, file);
}

/** The saved report, or null when there is no such run. */
export async function loadReport(runId: string): Promise<RunReport | null> {
  let text: string;
  try {
    text = await readFile(fileOf(runId), 'utf8');
  } catch {
    return null;
  }
  return RunReportSchema.parse(JSON.parse(text));
}
