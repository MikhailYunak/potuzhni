import { config, requireSerpApiKey } from '../config/config.js';
import { addDays, toIsoDate } from '../pipeline/util.js';
import { cached } from './cache.js';

// Google results through SerpAPI (https://serpapi.com/search-api), limited to
// pages Google dates inside a window that ends before C. Google dates by its
// own index, so the Researcher must still check each source's date.

export interface WebResult {
  url: string;
  title: string;
  snippet: string;
  /** The date Google shows for the result, if any. */
  date: string | null;
}

export interface SearchWindow {
  /** First day of the window. */
  from: string;
  /** C: results must be dated before this day. */
  before: string;
  /** Country code for Google's `gl` (local results). */
  country?: string;
}

/** 2026-06-01 → 6/1/2026 (Google's date range format). */
const usDate = (day: string) => {
  const [y, m, d] = day.split('-').map(Number);
  return `${m}/${d}/${y}`;
};

type Row = Record<string, unknown>;

async function serpApi(url: URL): Promise<Row> {
  const response = await fetch(url, { signal: AbortSignal.timeout(45_000) });
  const body = (await response.json().catch(() => ({}))) as Row;
  if (!response.ok || body.error) {
    throw new Error(`SerpAPI: ${String(body.error ?? response.status)}`);
  }
  return body;
}

/** Web search; `hit` is true when the answer came from the disk cache. */
export async function searchWeb(
  query: string,
  window: SearchWindow,
  num = 8,
): Promise<{ results: WebResult[]; hit: boolean }> {
  const url = new URL('https://serpapi.com/search.json');
  url.searchParams.set('engine', 'google');
  url.searchParams.set('q', query);
  url.searchParams.set('num', String(num));
  url.searchParams.set(
    'tbs',
    `cdr:1,cd_min:${usDate(window.from)},cd_max:${usDate(addDays(window.before, -1))}`,
  );
  if (window.country) url.searchParams.set('gl', window.country.toLowerCase());

  const key = url.href;
  url.searchParams.set('api_key', requireSerpApiKey());
  const { value, hit } = await cached(
    config.paths.searchCacheDir,
    key,
    async () => {
      const body = await serpApi(url);
      const rows = Array.isArray(body.organic_results)
        ? (body.organic_results as Row[])
        : [];
      return rows.slice(0, num).flatMap((row): WebResult[] => {
        if (typeof row.link !== 'string' || !/^https?:\/\//.test(row.link)) {
          return [];
        }
        return [
          {
            url: row.link,
            title: String(row.title ?? '').slice(0, 300),
            snippet: String(row.snippet ?? '').slice(0, 1000),
            date: toIsoDate(row.date),
          },
        ];
      });
    },
  );
  return { results: value, hit };
}
