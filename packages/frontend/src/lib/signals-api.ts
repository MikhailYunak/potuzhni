const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

export interface SignalFinding {
  id: string;
  buyer: string | null;
  cpvCodes: string[];
  source: string | null;
  type: string | null;
  summary: string | null;
  quote: string | null;
  dateQuote: string | null;
  signalDate: string | null;
  tenderDate: string | null;
  leadDays: number | null;
  url: string | null;
  tenderUrl: string | null;
  status: string;
  quoteFound: boolean | null;
  ruleVersion: string | null;
  ruleParameters: unknown;
  hypotheses: { item: string | null; reason: string | null }[];
}
export interface SignalRun {
  id: string;
  mode: 'demo' | 'rules' | 'search';
  status: 'running' | 'complete' | 'partial' | 'failed';
  createdAt: string;
  finishedAt: string | null;
  error: string | null;
  queries?: string[];
  engine?: string;
  report?: {
    kind: 'search' | 'rules';
    demo: boolean;
    asOf: string | null;
    runId: string | null;
    sourceCount: number;
    errors: (string | null)[];
    findings: SignalFinding[];
  };
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_URL}/api/signals${path}`, options);
  const data = await response.json().catch(() => ({}));
  if (!response.ok)
    throw new Error(data.error ?? `Request failed (${response.status})`);
  return data as T;
}
export const listSignalRuns = () => request<SignalRun[]>('/runs');
export const getSignalRun = (id: string, signal?: AbortSignal) =>
  request<SignalRun>(`/runs/${encodeURIComponent(id)}`, { signal });
export function startSignalRun(input: {
  mode: SignalRun['mode'];
  engine?: string;
  queries?: string[];
  allowPaid?: boolean;
}) {
  return request<SignalRun>('/runs', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
}
