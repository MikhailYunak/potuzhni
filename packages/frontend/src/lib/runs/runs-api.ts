import { createMockRun, getMockReport, subscribeMockRun } from './mock-runs';
import type { RunEvent, RunEventType, RunInput, RunReport } from './types';

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

/**
 * Runs are simulated in the browser until the backend has `/api/runs`.
 * Set VITE_MOCK_RUNS=false to use the real API and SSE stream.
 */
export const MOCK_RUNS = import.meta.env.VITE_MOCK_RUNS !== 'false';

const EVENT_TYPES: RunEventType[] = [
  'step',
  'run.awaiting_export',
  'run.finished',
  'run.error',
];
const TERMINAL: ReadonlySet<RunEventType> = new Set([
  'run.finished',
  'run.error',
]);

/** EventSource retries on its own; give up after this many failures in a row. */
const MAX_FAILED_RECONNECTS = 5;

async function readError(res: Response, fallback: string): Promise<Error> {
  const data = (await res.json().catch(() => ({}))) as { error?: string };
  return new Error(data.error ?? `${fallback} (${res.status})`);
}

export async function createRun(input: RunInput): Promise<string> {
  if (MOCK_RUNS) return createMockRun(input);
  const res = await fetch(`${API_URL}/api/runs`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(input),
  });
  if (!res.ok) throw await readError(res, 'Could not start the run');
  const data = (await res.json()) as { runId?: unknown };
  if (typeof data.runId !== 'string') {
    throw new Error('The server did not return a run ID');
  }
  return data.runId;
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
  return (await res.json()) as RunReport;
}

function parseEvent(data: string, fallbackType: RunEventType): RunEvent {
  const raw = JSON.parse(data) as Partial<RunEvent>;
  if (typeof raw.seq !== 'number' || typeof raw.message !== 'string') {
    throw new Error('Malformed run event');
  }
  return {
    seq: raw.seq,
    type: raw.type ?? fallbackType,
    step: raw.step ?? null,
    status: raw.status ?? null,
    message: raw.message,
    ts: raw.ts ?? new Date().toISOString(),
  };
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
