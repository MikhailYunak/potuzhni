import {
  type AgentPlan,
  type Calibration,
  type Candidate,
  candidateKey,
  type SearchExport,
} from './contracts.js';
import { forecastCandidates } from './forecast.js';
import { reviewCandidates } from './reviewer.js';
import type { RunAgent } from './structured.js';

export function collectCandidates(
  plan: AgentPlan,
  exports: SearchExport[],
): Candidate[] {
  const imports = new Map<string, SearchExport>();
  for (const entry of exports) {
    if (
      plan.input.route !== 'B' ||
      imports.has(entry.hypothesisId) ||
      !plan.hypotheses.some(
        (h) => h.id === entry.hypothesisId && h.search.status === 'ready',
      )
    ) {
      throw new Error(
        `Unknown, duplicate or unapproved search handoff: ${entry.hypothesisId}`,
      );
    }
    imports.set(entry.hypothesisId, entry);
  }
  const candidates = new Map<string, Candidate>();
  for (const hypothesis of plan.hypotheses) {
    const evidence =
      plan.input.route === 'A'
        ? plan.history.filter(({ id }) => hypothesis.evidenceIds.includes(id))
        : (imports.get(hypothesis.id)?.evidence ?? []);
    for (const item of evidence) {
      const key = candidateKey(hypothesis.id, item.id);
      if (candidates.has(key))
        throw new Error(`Duplicate evidence ID: ${item.id}`);
      candidates.set(key, { key, hypothesis, evidence: item });
    }
  }
  return [...candidates.values()];
}

export async function reviewAndForecast(
  plan: AgentPlan,
  exports: SearchExport[],
  calibration: Calibration[],
  runAgent: RunAgent,
) {
  const candidates = collectCandidates(plan, exports);
  const reviews = await reviewCandidates(candidates, plan.input.asOf, runAgent);
  const result = await forecastCandidates(
    candidates,
    reviews,
    plan.input.asOf,
    calibration,
    runAgent,
  );
  return {
    ...result,
    reviews,
    missingExports: plan.hypotheses
      .filter(
        (h) =>
          h.search.status === 'ready' &&
          !exports.some((entry) => entry.hypothesisId === h.id),
      )
      .map(({ id }) => id),
  };
}
