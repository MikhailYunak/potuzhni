// Web search over Brave Search and SerpAPI (Google), normalized to one shape.
// Ported from TS-script_buscar/src/search.ts (pre-existing work by the team).
// Docs: https://api-dashboard.search.brave.com/api-reference/web/search/get
//       https://serpapi.com/search-api
import type { SearchEngine } from '../../config/config.js';

export type Row = Record<string, unknown>;

/** One HTTP JSON call; injectable so tests never hit a provider. */
export type JsonRequest = (url: string, init?: RequestInit) => Promise<Row>;

export interface WebResult {
  url: string;
  title: string;
  snippet: string;
  query: string;
  engine: SearchEngine;
}

export interface SearchOptions {
  /** Results to request and keep (provider maximum differs; default 3). */
  count?: number;
  /**
   * Only results the engine dates on or before this day (YYYY-MM-DD). The engines
   * filter by their own index date, so the evidence date must still be checked.
   */
  publishedBefore?: string;
  /** With publishedBefore: only results dated on or after this day (default 2000-01-01). */
  publishedAfter?: string;
  request?: JsonRequest;
}

const MAX_RESPONSE_BYTES = 4_000_000;

/** GET/POST JSON with a timeout, no redirects and a response size cap. */
export async function requestJson(
  url: string,
  init: RequestInit = {},
): Promise<Row> {
  const response = await fetch(url, {
    ...init,
    redirect: 'error',
    signal: AbortSignal.timeout(60_000),
  });
  if (!response.ok || !response.body) {
    await response.body?.cancel();
    throw new Error('Provider unavailable');
  }
  const reader = response.body.getReader();
  let size = 0;
  const chunks: Uint8Array[] = [];
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_RESPONSE_BYTES)
        throw new Error('Provider response too large');
      chunks.push(value);
    }
  } finally {
    await reader.cancel();
  }
  const result = JSON.parse(Buffer.concat(chunks).toString('utf8')) as unknown;
  if (!result || typeof result !== 'object' || Array.isArray(result))
    throw new Error('Provider returned no object');
  if ((result as Row).error) throw new Error('Provider returned an error');
  return result as Row;
}

/** Throws unless the value is a plain http(s) URL without credentials. */
export function publicLink(value: unknown): string {
  if (typeof value !== 'string') throw new Error('A source URL is required');
  const url = new URL(value);
  if (
    !['http:', 'https:'].includes(url.protocol) ||
    !url.hostname ||
    url.username ||
    url.password
  )
    throw new Error('Invalid source URL');
  return value;
}

export function validQuery(query: string): boolean {
  return (
    query.trim().length > 0 &&
    query.length <= 600 &&
    query.trim().split(/\s+/).length <= 75
  );
}

/** 2026-06-01 -> 6/1/2026 (Google date range format). */
const usDate = (day: string) => {
  const [y, m, d] = day.split('-').map(Number);
  return `${m}/${d}/${y}`;
};

export async function searchWeb(
  query: string,
  engine: SearchEngine,
  key: string,
  options: SearchOptions = {},
): Promise<WebResult[]> {
  if (!validQuery(query)) throw new Error('Invalid search query');
  const count = options.count ?? 3;
  const request = options.request ?? requestJson;
  const url = new URL(
    engine === 'brave'
      ? 'https://api.search.brave.com/res/v1/web/search'
      : 'https://serpapi.com/search.json',
  );
  url.searchParams.set('q', query);
  let result: Row;
  if (engine === 'brave') {
    url.searchParams.set('count', String(count));
    if (options.publishedBefore)
      url.searchParams.set(
        'freshness',
        `${options.publishedAfter ?? '2000-01-01'}to${options.publishedBefore}`,
      );
    result = await request(url.href, {
      headers: { 'X-Subscription-Token': key, Accept: 'application/json' },
    });
  } else {
    url.searchParams.set('engine', 'google');
    url.searchParams.set('num', String(count));
    if (options.publishedBefore)
      url.searchParams.set(
        'tbs',
        `cdr:1,cd_min:${usDate(options.publishedAfter ?? '2000-01-01')},cd_max:${usDate(options.publishedBefore)}`,
      );
    url.searchParams.set('api_key', key);
    result = await request(url.href);
  }
  const rows =
    engine === 'brave'
      ? (result.web as Row | undefined)?.results
      : result.organic_results;
  if (!Array.isArray(rows)) return [];
  return rows.slice(0, count).flatMap((value: unknown) => {
    try {
      const row = value as Row;
      const link = new URL(publicLink(engine === 'brave' ? row.url : row.link));
      link.hash = '';
      return [
        {
          url: link.href,
          title: String(row.title ?? '').slice(0, 500),
          snippet: String(
            (engine === 'brave' ? row.description : row.snippet) ?? '',
          ).slice(0, 3000),
          query,
          engine,
        },
      ];
    } catch {
      return [];
    }
  });
}
