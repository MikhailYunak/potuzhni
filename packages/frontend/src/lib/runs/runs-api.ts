import {
  type RunDataParts,
  type RunReport,
  RunReportSchema,
} from '@org/contracts';
import type { UIMessage } from 'ai';

export const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

/** The messages of the run stream: only data parts, no text. */
export type RunMessage = UIMessage<never, RunDataParts>;

/** The first problem of a failed contract check, as one readable line. */
function describe(error: {
  issues: { path: (string | number)[]; message: string }[];
}): string {
  const issue = error.issues[0];
  return issue ? `${issue.path.join('.') || 'value'}: ${issue.message}` : '';
}

/** GET /api/runs/:id: the saved report, also while the run is going. */
export async function fetchRunReport(
  runId: string,
  signal?: AbortSignal,
): Promise<RunReport> {
  const res = await fetch(`${API_URL}/api/runs/${encodeURIComponent(runId)}`, {
    signal,
  });
  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(data.error ?? `Could not load the run (${res.status})`);
  }
  const report = RunReportSchema.safeParse(await res.json());
  if (!report.success) {
    throw new Error(
      `The report does not match the contract (${describe(report.error)})`,
    );
  }
  return report.data;
}
