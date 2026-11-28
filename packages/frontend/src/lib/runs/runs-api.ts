import {
  CreateRunResponseSchema,
  type RunEvent,
  RunEventSchema,
  type RunEventType,
  RunEventTypeSchema,
  type RunInput,
  RunInputSchema,
  type RunReport,
  RunReportSchema,
} from '@org/contracts';
import { createMockRun, getMockReport, subscribeMockRun } from './mock-runs';

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

/**
 * Runs are simulated in the browser until the backend has `/api/runs`.
 * Set VITE_MOCK_RUNS=false to use the real API and SSE stream.
 */
export const MOCK_RUNS = import.meta.env.VITE_MOCK_RUNS !== 'false';

const EVENT_TYPES = RunEventTypeSchema.options;
const TERMINAL: ReadonlySet<RunEventType> = new Set([
  'run.finished',
  'run.error',
]);

/** EventSource retries on its own; give up after this many failures in a row. */
const MAX_FAILED_RECONNECTS = 5;

/** The first problem of a failed contract check, as one readable line. */
function describe(error: {
  issues: { path: (string | number)[]; message: string }[];
}): string {
  const issue = error.issues[0];
  return issue ? `${issue.path.join('.') || 'value'}: ${issue.message}` : '';
}

async function readError(res: Response, fallback: string): Promise<Error> {
  const data = (await res.json().catch(() => ({}))) as { error?: string };
  return new Error(data.error ?? `${fallback} (${res.status})`);
}

export async function createRun(input: RunInput): Promise<string> {
  const checked = RunInputSchema.safeParse(input);
  if (!checked.success) throw new Error(describe(checked.error));
  if (MOCK_RUNS) return createMockRun(checked.data);
  const res = await fetch(`${API_URL}/api/runs`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(checked.data),
  });
  if (!res.ok) throw await readError(res, 'Could not start the run');
  const data = CreateRunResponseSchema.safeParse(await res.json());
  if (!data.success) throw new Error('The server did not return a run ID');
  return data.data.runId;
}

export async function fetchRunReport(
  runId: string,
  signal?: AbortSignal,
): Promise<RunReport> {
  if (MOCK_RUNS) return getMockReport(runId);
  const res = await fetch(
    `${API_URL}/api/runs/${encodeURIComponent(runId)}/report`,
    { signal },
  );
  if (!res.ok) throw await readError(res, 'Could not load the run');
  // The schema also fills the records of stages that have not run yet.
  const report = RunReportSchema.safeParse(await res.json());
  if (!report.success) {
    throw new Error(
      `The report does not match the contract (${describe(report.error)})`,
    );
  }
  return report.data;
}

function parseEvent(data: string, fallbackType: RunEventType): RunEvent {
  const raw = JSON.parse(data) as Record<string, unknown>;
  // A named SSE event may leave its type out of the payload.
  return RunEventSchema.parse({ type: fallbackType, ...raw });
}

export interface RunStreamHandlers {
  onEvent: (event: RunEvent) => void;
  onError: (error: Error) => void;
}

/**
 * Follows a run's events. On reconnect the browser sends Last-Event-ID and the
 * server replays what was missed; duplicates are dropped by `seq` downstream.
 * Returns a function that stops listening.
 */
export function subscribeRunEvents(
  runId: string,
  { onEvent, onError }: RunStreamHandlers,
): () => void {
  if (MOCK_RUNS) return subscribeMockRun(runId, onEvent, onError);

  const source = new EventSource(
    `${API_URL}/api/runs/${encodeURIComponent(runId)}/events`,
  );
  let failures = 0;

  const listener = (fallbackType: RunEventType) => (msg: MessageEvent) => {
    failures = 0;
    let event: RunEvent;
    try {
      event = parseEvent(String(msg.data), fallbackType);
    } catch {
      onError(new Error('The run stream sent an unreadable event'));
      return;
    }
    onEvent(event);
    if (TERMINAL.has(event.type)) source.close();
  };

  // Events may come unnamed (`message`) or named after their type.
  source.onmessage = listener('step');
  for (const type of EVENT_TYPES) {
    source.addEventListener(type, listener(type));
  }
  source.onerror = () => {
    failures += 1;
    if (
      source.readyState === EventSource.CLOSED ||
      failures > MAX_FAILED_RECONNECTS
    ) {
      source.close();
      onError(new Error('Lost the connection to the run stream'));
    }
  };

  return () => source.close();
}
