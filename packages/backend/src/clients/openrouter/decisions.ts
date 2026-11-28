// OpenRouter Decisions API: typed judgments from "decision models" such as
// typesafe/jev-1.14. These models do not work on /chat/completions, so they are
// called here with plain fetch instead of through the AI SDK.
// Docs: https://openrouter.ai/docs/guides/features/decisions (alpha endpoint).
//
// Verified live (2026-11-28, jev-1.14):
// - usage.cost is USD (equals cost_details.upstream_inference_cost), ~$0.00002 per small call.
// - `noul` answers carry only `noul` (0..1); `confidence` came back on `choice` only.
// - Answers hold numbers, never a written reason: ask several narrow questions and
//   build the explanation from their scores.
// - Errors: HTTP 4xx/5xx with { error: { message, code } }.

const ENDPOINT = 'https://openrouter.ai/api/alpha/decisions';
const TIMEOUT_MS = 30_000;
const RETRIES = 2;

/** Yes/no question; the answer is a probability of "true" (0..1). */
export interface NoulQuestion {
  type: 'noul';
  instructions: string;
  criteria?: { true: string; false: string };
}

/** Pick one option; criteria maps each option key to its description. */
export interface ChoiceQuestion {
  type: 'choice';
  instructions: string;
  criteria: Record<string, string>;
}

/** Ordered scale; criteria lists the levels, lowest first. Answer is 0..N-1. */
export interface ScoreQuestion {
  type: 'score';
  instructions: string;
  criteria: string[];
}

export type DecisionQuestion = NoulQuestion | ChoiceQuestion | ScoreQuestion;

export type DecisionAnswer =
  | { type: 'noul'; noul: number; confidence?: number }
  | {
      type: 'choice';
      choice: string;
      probabilities: Record<string, number>;
      confidence?: number;
    }
  | {
      type: 'score';
      score: number;
      legend: Record<string, string>;
      probabilities: Record<string, number>;
      confidence?: number;
    }
  /** The model declined: treat as "not answered", not as a negative verdict. */
  | { type: 'refusal' };

export interface DecisionUsage {
  input_tokens: number;
  output_tokens: number;
  /** USD. */
  cost: number;
}

export interface DecisionRequest<K extends string> {
  apiKey: string;
  model: string;
  /** The facts to judge. Objects with named fields work best. */
  state: string | Record<string, unknown> | unknown[];
  /** Question keys: 1-64 ASCII letters, digits, `_` or `-`. */
  questions: Record<K, DecisionQuestion>;
}

export interface DecisionResult<K extends string> {
  id: string;
  /** Exact model build, e.g. typesafe/jev-1.14-20261014. */
  model: string;
  answers: Record<K, DecisionAnswer>;
  usage: DecisionUsage;
}

export class DecisionsApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(`OpenRouter Decisions API ${status}: ${message}`);
    this.name = 'DecisionsApiError';
  }
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Sends one decisions request; retries 429 and 5xx twice. */
export async function submitDecision<K extends string>(
  request: DecisionRequest<K>,
): Promise<DecisionResult<K>> {
  const { apiKey, ...body } = request;
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const data = (await res.json().catch(() => ({}))) as {
      error?: { message?: string };
    } & Partial<DecisionResult<K>>;

    if (res.ok) {
      return data as DecisionResult<K>;
    }
    const retryable = res.status === 429 || res.status >= 500;
    if (!retryable || attempt >= RETRIES) {
      throw new DecisionsApiError(
        res.status,
        data.error?.message ?? res.statusText,
      );
    }
    await sleep(1000 * 2 ** attempt);
  }
}
