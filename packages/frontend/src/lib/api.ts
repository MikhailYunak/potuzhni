const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

export interface BusinessModelSummary {
  id: string;
  name: string;
  description: string;
}

export interface StepResult {
  stepId: string;
  stepName: string;
  output: string;
}

export interface RunBusinessModelResult {
  businessModelId: string;
  businessModelName: string;
  steps: StepResult[];
}

export async function listBusinessModels(): Promise<BusinessModelSummary[]> {
  const res = await fetch(`${API_URL}/api/business-models`);
  if (!res.ok) {
    throw new Error(`Failed to load business models (${res.status})`);
  }
  const data = (await res.json()) as { businessModels: BusinessModelSummary[] };
  return data.businessModels;
}

export async function runBusinessModel(
  businessModelId: string,
  input: string,
): Promise<RunBusinessModelResult> {
  const res = await fetch(
    `${API_URL}/api/business-models/${businessModelId}/run`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ input }),
    },
  );
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error ?? `Request failed (${res.status})`);
  }
  return data as RunBusinessModelResult;
}
