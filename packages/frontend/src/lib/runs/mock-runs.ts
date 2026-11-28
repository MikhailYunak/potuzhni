import {
  type RunEvent,
  type RunEventType,
  type RunInput,
  type RunReport,
  RunReportSchema,
  type RunStatus,
  type StepStatus,
} from '@org/contracts';
import { buildMockRecords } from './mock-report';

// A browser-only stand-in for the run engine, used until `/api/runs` exists.
// Each run is a timed script of events, stored with its start time in
// localStorage, so a reload replays what has already happened and then
// continues live, the same way an SSE reconnect would. All numbers are made up.

const STORAGE_KEY = 'potuzhni.mockRuns';
const MAX_STORED_RUNS = 20;

/** Put this in the supplier name to make a mock run fail at the review step. */
export const MOCK_FAIL_TAG = '#fail';

interface StoredRun {
  id: string;
  input: RunInput;
  createdAt: number;
}

interface ScriptLine {
  /** Milliseconds after the run started. */
  at: number;
  type: RunEventType;
  step: string | null;
  status: StepStatus | null;
  message: string;
}

/** Step id, message while running, message when done, duration in ms. */
type StepScript = [string, string, string, number];

function loadRuns(): Record<string, StoredRun> {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
  } catch {
    return {};
  }
}

function saveRuns(runs: Record<string, StoredRun>): void {
  const kept = Object.values(runs)
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, MAX_STORED_RUNS);
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(Object.fromEntries(kept.map((run) => [run.id, run]))),
  );
}

const joined = (items: string[]) => (items.length ? items.join(', ') : 'any');

function runSteps(input: RunInput): StepScript[] {
  const through = `Revealing tenders published through ${input.evaluationThrough}`;
  return [
    [
      'history',
      `Reading notices, lots and awards public by ${input.asOf} (CPV ${joined(input.cpvPrefixes)}; ${joined(input.countries)})`,
      '214 procedures in scope',
      1600,
    ],
    [
      'generate',
      'Proposing hypotheses from expiries, recurring purchases and plans',
      '3 hypotheses',
      2200,
    ],
    [
      'evidence',
      'Linking each hypothesis to named notice and lot records',
      '5 dated evidence records',
      1800,
    ],
    [
      'review',
      'Checking sources, quotes and public dates in a separate call',
      '3 supported · 1 contradicted · 1 needs review',
      2000,
    ],
    [
      'dating',
      'Fitting offsets from earlier completed cases',
      '2 windows from calibrated lags · 1 from a declared rule',
      1400,
    ],
    [
      'freeze',
      'Persisting forecasts before any outcome lookup',
      '3 forecasts frozen',
      900,
    ],
    ['verify', through, '1 hit · 1 timing miss · 1 unresolved', 2000],
    ['report', 'Writing report.json and report.md', 'Report ready', 800],
  ];
}

function buildScript(input: RunInput): ScriptLine[] {
  const lines: ScriptLine[] = [];
  let t = 400;
  const fails = input.supplier.toLowerCase().includes(MOCK_FAIL_TAG);

  // Returns false once the run has failed, so the caller stops.
  const runStep = ([step, running, done, ms]: StepScript): boolean => {
    lines.push({
      at: t,
      type: 'step',
      step,
      status: 'running',
      message: running,
    });
    t += ms;
    if (fails && step === 'review') {
      const message =
        'Evidence Reviewer failed: the model provider returned 401 Unauthorized (simulated error)';
      lines.push({ at: t, type: 'step', step, status: 'failed', message });
      lines.push({ at: t, type: 'run.error', step, status: 'failed', message });
      return false;
    }
    lines.push({ at: t, type: 'step', step, status: 'done', message: done });
    t += 300;
    return true;
  };

  for (const step of runSteps(input)) {
    if (!runStep(step)) return lines;
  }

  lines.push({
    at: t,
    type: 'run.finished',
    step: null,
    status: null,
    message: 'Run finished',
  });
  return lines;
}

function toEvents(run: StoredRun): RunEvent[] {
  return buildScript(run.input).map((line, i) => ({
    seq: i + 1,
    type: line.type,
    step: line.step,
    status: line.status,
    message: line.message,
    ts: new Date(run.createdAt + line.at).toISOString(),
  }));
}

function findRun(id: string): StoredRun {
  const run = loadRuns()[id];
  if (!run) throw new Error(`Run ${id} was not found`);
  return run;
}

export function createMockRun(input: RunInput): string {
  const id = `mock-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  saveRuns({ ...loadRuns(), [id]: { id, input, createdAt: Date.now() } });
  return id;
}

/** Plays the run's events in order: past ones at once, later ones on time. */
export function subscribeMockRun(
  id: string,
  onEvent: (event: RunEvent) => void,
  onError: (error: Error) => void,
): () => void {
  let events: RunEvent[];
  try {
    events = toEvents(findRun(id));
  } catch (error) {
    const timer = setTimeout(() => onError(error as Error), 0);
    return () => clearTimeout(timer);
  }
  const now = Date.now();
  const timers = events.map((event) =>
    setTimeout(() => onEvent(event), Math.max(0, Date.parse(event.ts) - now)),
  );
  return () => {
    for (const timer of timers) clearTimeout(timer);
  };
}

const EMPTY_RECORDS = {
  hypotheses: [],
  evidence: [],
  forecasts: [],
  outcomes: [],
};

export function getMockReport(id: string): RunReport {
  const run = findRun(id);
  const events = toEvents(run);
  const happened = events.filter((e) => Date.parse(e.ts) <= Date.now());
  const last = happened[happened.length - 1];
  let status: RunStatus = 'running';
  if (last?.type === 'run.finished') status = 'finished';
  else if (last?.type === 'run.error') status = 'failed';

  // Parsed like a real report, so the mock cannot drift from the contract.
  return RunReportSchema.parse({
    runId: run.id,
    status,
    input: run.input,
    synthetic: true,
    ...(status === 'finished'
      ? buildMockRecords(run.input, run.createdAt)
      : EMPTY_RECORDS),
    costUsd: null,
  });
}
