import type {
  RunEvent,
  RunEventType,
  RunInput,
  RunReport,
  RunStatus,
  StepStatus,
  Verdict,
} from './types';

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

function routeSteps(input: RunInput): StepScript[] {
  const through = `Revealing tenders published through ${input.evaluationThrough}`;
  if (input.route === 'A') {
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
        '4 hypotheses',
        2200,
      ],
      [
        'evidence',
        'Linking each hypothesis to named notice and lot records',
        '9 dated evidence records',
        1800,
      ],
      [
        'review',
        'Checking sources, quotes and public dates in a separate call',
        '6 supported · 2 contradicted · 1 needs review',
        2000,
      ],
      [
        'dating',
        'Fitting offsets from earlier completed cases',
        '3 windows from calibrated lags · 1 abstained',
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
  return [
    [
      'generate',
      'Proposing event → purchase mechanisms from the catalog',
      '5 ideas',
      2200,
    ],
    [
      'admission',
      'Checking product fit, specificity, novelty and budget',
      '2 admitted for search · 3 skipped with reasons',
      1500,
    ],
  ];
}

// Route B pauses for the operator handoff, then continues with these steps.
const ROUTE_B_AFTER_EXPORT: StepScript[] = [
  [
    'import',
    'Binding the export to hypothesis H-2',
    '6 sources · 3 findings · 1 undated lead',
    1500,
  ],
  [
    'review',
    'Checking sources, quotes and public dates in a separate call',
    '2 supported · 1 needs review',
    1800,
  ],
  [
    'dating',
    'Looking for a declared rule or calibrated lags',
    '1 window from a declared rule · 1 abstained',
    1200,
  ],
  [
    'freeze',
    'Persisting forecasts before any outcome lookup',
    '1 forecast frozen',
    900,
  ],
];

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

  for (const step of routeSteps(input)) {
    if (!runStep(step)) return lines;
  }

  if (input.route === 'B') {
    lines.push({
      at: t,
      type: 'step',
      step: 'export',
      status: 'running',
      message: 'Saving the prompt and hypothesis ID for the search tool',
    });
    t += 900;
    lines.push({
      at: t,
      type: 'run.awaiting_export',
      step: 'export',
      status: 'paused',
      message:
        'Paused: run the search tool, then import its Obsidian export with the CLI import command',
    });
    t += 5000;
    lines.push({
      at: t,
      type: 'step',
      step: 'export',
      status: 'done',
      message: 'Export imported (the mock resumes on its own)',
    });
    t += 300;
    for (const step of ROUTE_B_AFTER_EXPORT) {
      if (!runStep(step)) return lines;
    }
    runStep([
      'verify',
      `Revealing tenders published through ${input.evaluationThrough}`,
      '1 unresolved: the window is still open',
      1800,
    ]);
    runStep([
      'report',
      'Writing report.json and report.md',
      'Report ready',
      800,
    ]);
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

const OUTCOMES: Record<RunInput['route'], Partial<Record<Verdict, number>>> = {
  A: { hit: 1, timing_miss: 1, unresolved: 1 },
  B: { unresolved: 1 },
};

export function getMockReport(id: string): RunReport {
  const run = findRun(id);
  const events = toEvents(run);
  const happened = events.filter((e) => Date.parse(e.ts) <= Date.now());
  const last = happened[happened.length - 1];
  let status: RunStatus = 'running';
  if (last?.type === 'run.finished') status = 'finished';
  else if (last?.type === 'run.error') status = 'failed';
  else if (last?.type === 'run.awaiting_export') status = 'awaiting_export';

  const finished = status === 'finished';
  const routeA = run.input.route === 'A';
  return {
    runId: run.id,
    status,
    input: run.input,
    synthetic: true,
    counts: finished
      ? {
          hypotheses: routeA ? 4 : 5,
          evidence: routeA ? 9 : 3,
          forecasts: routeA ? 3 : 1,
        }
      : { hypotheses: 0, evidence: 0, forecasts: 0 },
    outcomes: finished ? OUTCOMES[run.input.route] : {},
    costUsd: null,
  };
}
