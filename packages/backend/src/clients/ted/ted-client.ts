// Low-level client for the TED Search API v3 (anonymous, no API key).
// Spec: https://api.ted.europa.eu/api-v3.yaml (Swagger UI: https://api.ted.europa.eu/swagger)
//   POST https://api.ted.europa.eu/v3/notices/search
// Limits (from the spec): 250 notices per page, 10,000 fields per page
// (fields.length * limit), 15,000 retrievable notices in PAGE_NUMBER mode
// (ITERATION mode has no cap). No rate-limit headers are sent, but bursts of
// ~10 requests get a 429 from nginx, so requests are serialised and spaced out.

const SEARCH_URL = 'https://api.ted.europa.eu/v3/notices/search';

export const TED_MAX_PAGE_SIZE = 250;
export const TED_MAX_FIELDS_PER_PAGE = 10_000;
export const TED_MAX_PAGE_NUMBER_RESULTS = 15_000;

const MIN_INTERVAL_MS = Number(process.env.TED_MIN_INTERVAL_MS ?? 1000);
const TIMEOUT_MS = Number(process.env.TED_TIMEOUT_MS ?? 20_000);
const MAX_RETRIES = 2;

export type TedScope = 'ALL' | 'ACTIVE' | 'LATEST';

export interface TedSearchRequest {
  /** Expert query, e.g. `buyer-country=FIN AND publication-date>=today(-7) SORT BY publication-date DESC`. */
  query: string;
  /** Fields to return (see the `fields` enum in the spec). `links` always comes back. */
  fields: string[];
  /** Notices per page, 0–250. Default 10. */
  limit?: number;
  /** 1-based page (PAGE_NUMBER mode only). */
  page?: number;
  /** ALL (default), ACTIVE (still open) or LATEST (current OJ S issue only). */
  scope?: TedScope;
  paginationMode?: 'PAGE_NUMBER' | 'ITERATION';
  /** Token from the previous ITERATION page; omit on the first call. */
  iterationNextToken?: string;
  onlyLatestVersions?: boolean;
  /** Only check the query syntax; returns no notices. */
  checkQuerySyntax?: boolean;
}

/** A notice as TED returns it: field name -> value (strings, arrays or i18n objects). */
export type TedRawNotice = Record<string, unknown> & {
  'publication-number'?: string;
  links?: Record<string, Record<string, string>>;
};

export interface TedSearchResponse {
  notices: TedRawNotice[];
  totalNoticeCount: number | null;
  iterationNextToken: string | null;
  timedOut: boolean;
}

/** TED error body: `{ message, error: { type, location?, fieldName?, ... } }`. */
export class TedApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    /** e.g. QUERY_SYNTAX_ERROR, QUERY_UNKNOWN_FIELD, SEARCH_EXCEEDS_MAX_LIMIT */
    readonly type?: string,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = 'TedApiError';
  }
}

// One request at a time, at least MIN_INTERVAL_MS apart.
let queue: Promise<unknown> = Promise.resolve();
let lastRequestAt = 0;

function throttled<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(async () => {
    const wait = lastRequestAt + MIN_INTERVAL_MS - Date.now();
    if (wait > 0) await sleep(wait);
    try {
      return await task();
    } finally {
      lastRequestAt = Date.now();
    }
  });
  queue = run.catch(() => undefined);
  return run;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function validate(request: TedSearchRequest): void {
  const limit = request.limit ?? 10;
  if (!request.query.trim()) throw new TedApiError(400, 'Empty TED query');
  if (request.fields.length === 0) {
    throw new TedApiError(400, 'TED search needs at least one field');
  }
  if (limit < 0 || limit > TED_MAX_PAGE_SIZE) {
    throw new TedApiError(400, `limit must be 0–${TED_MAX_PAGE_SIZE}`);
  }
  if (request.fields.length * limit > TED_MAX_FIELDS_PER_PAGE) {
    throw new TedApiError(
      400,
      `fields × limit must be ≤ ${TED_MAX_FIELDS_PER_PAGE} (got ${request.fields.length} × ${limit})`,
    );
  }
}

async function postOnce(body: string): Promise<Response> {
  return fetch(SEARCH_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body,
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
}

async function toError(response: Response): Promise<TedApiError> {
  const text = await response.text();
  try {
    const json = JSON.parse(text) as {
      message?: string;
      error?: { type?: string };
    };
    return new TedApiError(
      response.status,
      json.message ?? `TED search failed (${response.status})`,
      json.error?.type,
      json.error,
    );
  } catch {
    return new TedApiError(
      response.status,
      `TED search failed (${response.status}): ${text.slice(0, 200)}`,
    );
  }
}

/**
 * One call to the TED search endpoint. Retries 429 and 5xx twice with backoff;
 * a 400 (bad query) is thrown at once as a TedApiError with TED's message.
 */
export async function tedSearch(
  request: TedSearchRequest,
): Promise<TedSearchResponse> {
  validate(request);
  const body = JSON.stringify(request);

  for (let attempt = 0; ; attempt++) {
    const response = await throttled(() => postOnce(body));
    if (response.ok) {
      const json = (await response.json()) as Partial<TedSearchResponse>;
      return {
        notices: json.notices ?? [],
        totalNoticeCount: json.totalNoticeCount ?? null,
        iterationNextToken: json.iterationNextToken ?? null,
        timedOut: json.timedOut ?? false,
      };
    }

    const retryable = response.status === 429 || response.status >= 500;
    if (!retryable || attempt >= MAX_RETRIES) throw await toError(response);

    await response.body?.cancel();
    const retryAfter = Number(response.headers.get('retry-after'));
    await sleep(retryAfter > 0 ? retryAfter * 1000 : 2000 * 2 ** attempt);
  }
}

/**
 * Every notice for a query, using ITERATION mode (no 15k cap), up to `maxNotices`.
 * Yields one page at a time.
 */
export async function* tedIterate(
  request: Omit<
    TedSearchRequest,
    'paginationMode' | 'iterationNextToken' | 'page'
  >,
  maxNotices = 1000,
): AsyncGenerator<TedRawNotice[]> {
  let token: string | undefined;
  let seen = 0;
  while (seen < maxNotices) {
    const limit = Math.min(
      request.limit ?? TED_MAX_PAGE_SIZE,
      maxNotices - seen,
    );
    const page = await tedSearch({
      ...request,
      limit,
      paginationMode: 'ITERATION',
      iterationNextToken: token,
    });
    if (page.notices.length === 0) return;
    seen += page.notices.length;
    yield page.notices;
    if (!page.iterationNextToken) return;
    token = page.iterationNextToken;
  }
}
