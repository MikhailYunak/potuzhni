import { type DeepAnalysis, DeepAnalysisSchema } from '@org/contracts';
import { useCallback, useState } from 'react';
import { API_URL } from './runs/runs-api';

const PROFILE_KEY = 'potuzhni.businessProfile';

/** The supplier's own description, kept in this browser. */
export function useBusinessProfile(): [string, (value: string) => void] {
  const [profile, setProfile] = useState(
    () => localStorage.getItem(PROFILE_KEY) ?? '',
  );
  const save = useCallback((value: string) => {
    setProfile(value);
    localStorage.setItem(PROFILE_KEY, value);
  }, []);
  return [profile, save];
}

/** POST /api/analysis: a stronger model's reading of one forecast. */
export async function requestDeepAnalysis(
  runId: string,
  forecastId: string,
  profile: string,
): Promise<DeepAnalysis> {
  const res = await fetch(`${API_URL}/api/analysis`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ runId, forecastId, profile }),
  });
  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(data.error ?? `Deep analysis failed (${res.status})`);
  }
  return DeepAnalysisSchema.parse(await res.json());
}
