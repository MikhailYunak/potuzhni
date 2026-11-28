// High-level TED operations used by routes, scripts and agent tools.

import { loadCountryCodes } from './countries.js';
import {
  TED_MAX_PAGE_NUMBER_RESULTS,
  TED_MAX_PAGE_SIZE,
  type TedScope,
  tedIterate,
  tedSearch,
} from './ted-client.js';
import {
  normalizeTedNotice,
  TED_NOTICE_FIELDS,
  type TedNotice,
} from './ted-notice.js';
import { buildTedQuery, type TedFilters } from './ted-query.js';

export interface TedSearchOptions {
  /** Notices per page, 1–250. Default 20. */
  limit?: number;
  /** 1-based page. page × limit must stay within 15,000. */
  page?: number;
  /** ACTIVE = only notices that are still open. Default ALL. */
  scope?: TedScope;
}

export interface TedSearchResult {
  /** The expert query that was sent, so results can be reproduced. */
  query: string;
  totalCount: number | null;
  notices: TedNotice[];
}

/** Normaliser with dataset-style country codes, or TED's ISO-3 if the code list is unavailable. */
async function normalizer() {
  const countries = await loadCountryCodes().catch(() => undefined);
  return (raw: Parameters<typeof normalizeTedNotice>[0]) =>
    normalizeTedNotice(raw, countries);
}

function checkPaging(limit: number, page: number) {
  if (limit < 1 || limit > TED_MAX_PAGE_SIZE) {
    throw new Error(`limit must be 1–${TED_MAX_PAGE_SIZE}`);
  }
  if (page < 1 || page * limit > TED_MAX_PAGE_NUMBER_RESULTS) {
    throw new Error(
      `page × limit must be ≤ ${TED_MAX_PAGE_NUMBER_RESULTS}; use iterateTedNotices for more`,
    );
  }
}

/** Runs a raw TED expert query and returns normalised notices. */
export async function searchTedByQuery(
  query: string,
  { limit = 20, page = 1, scope = 'ALL' }: TedSearchOptions = {},
): Promise<TedSearchResult> {
  checkPaging(limit, page);
  const [response, normalize] = await Promise.all([
    tedSearch({ query, fields: [...TED_NOTICE_FIELDS], limit, page, scope }),
    normalizer(),
  ]);
  return {
    query,
    totalCount: response.totalNoticeCount,
    notices: response.notices.map(normalize),
  };
}

/** Searches TED with structured filters (see TedFilters). */
export async function searchTedNotices(
  filters: TedFilters,
  options?: TedSearchOptions,
): Promise<TedSearchResult> {
  return searchTedByQuery(await buildTedQuery(filters), options);
}

/** One notice by publication number (`825248-2026`), or null if TED has none. */
export async function getTedNotice(
  publicationNumber: string,
): Promise<TedNotice | null> {
  if (!/^\d{1,8}-\d{4}$/.test(publicationNumber)) {
    throw new Error(
      `Invalid TED publication number "${publicationNumber}", e.g. 825248-2026`,
    );
  }
  const { notices } = await searchTedByQuery(
    `publication-number=${publicationNumber}`,
    {
      limit: 1,
    },
  );
  return notices[0] ?? null;
}

/** Every notice of one procedure (PIN -> CN -> CAN), oldest first. */
export async function getTedProcedure(
  procedureId: string,
): Promise<TedNotice[]> {
  if (!/^[0-9a-f-]{36}$/i.test(procedureId)) {
    throw new Error(`Invalid TED procedure id "${procedureId}" (a UUID)`);
  }
  const { notices } = await searchTedByQuery(
    `procedure-identifier=${procedureId} SORT BY publication-date DESC`,
    { limit: 50 },
  );
  return notices.reverse();
}

/** Checks an expert query's syntax without running it. Returns null if valid, else the error. */
export async function checkTedQuery(query: string): Promise<string | null> {
  try {
    await tedSearch({
      query,
      fields: ['publication-number'],
      checkQuerySyntax: true,
    });
    return null;
  } catch (error) {
    return (error as Error).message;
  }
}

/**
 * Pulls up to `maxNotices` notices for bulk jobs (backtests, caching), past the
 * 15k page limit. Slow: about one second per 250 notices.
 */
export async function* iterateTedNotices(
  filters: TedFilters | string,
  maxNotices = 1000,
): AsyncGenerator<TedNotice[]> {
  const query =
    typeof filters === 'string' ? filters : await buildTedQuery(filters);
  const normalize = await normalizer();
  for await (const page of tedIterate(
    { query, fields: [...TED_NOTICE_FIELDS], limit: TED_MAX_PAGE_SIZE },
    maxNotices,
  )) {
    yield page.map(normalize);
  }
}
