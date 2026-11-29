import { config } from '../config/config.js';
import type { TenderNotice } from '../dataset/tenders-after.js';
import { cached } from './cache.js';

// Calls for competition from TED, the EU's live tender journal (Search API v3,
// anonymous): https://api.ted.europa.eu/swagger. A second source of real
// tenders Y next to the dataset, which holds only a sample.

const SEARCH_URL = 'https://api.ted.europa.eu/v3/notices/search';
// Calls for competition and prior information notices (the first public
// announcement of a tender).
const TENDER_TYPES =
  'notice-type IN (cn-standard cn-social cn-desg pin-only pin-cfc-standard pin-cfc-social)';
const FIELDS = [
  'publication-number',
  'publication-date',
  'notice-type',
  'notice-title',
  'buyer-name',
  'classification-cpv',
  'description-proc',
  'buyer-city',
];

// TED uses ISO 3166 alpha-3 country codes.
const ISO3: Record<string, string> = {
  AT: 'AUT',
  BE: 'BEL',
  BG: 'BGR',
  CH: 'CHE',
  CY: 'CYP',
  CZ: 'CZE',
  DE: 'DEU',
  DK: 'DNK',
  EE: 'EST',
  EL: 'GRC',
  ES: 'ESP',
  FI: 'FIN',
  FR: 'FRA',
  GB: 'GBR',
  GR: 'GRC',
  HR: 'HRV',
  HU: 'HUN',
  IE: 'IRL',
  IS: 'ISL',
  IT: 'ITA',
  LI: 'LIE',
  LT: 'LTU',
  LU: 'LUX',
  LV: 'LVA',
  MT: 'MLT',
  NL: 'NLD',
  NO: 'NOR',
  PL: 'POL',
  PT: 'PRT',
  RO: 'ROU',
  SE: 'SWE',
  SI: 'SVN',
  SK: 'SVK',
  UK: 'GBR',
};

/** Countries whose tenders TED publishes (EU, EEA, Switzerland, UK). */
export function tedCovers(country: string): boolean {
  return country.toUpperCase() in ISO3;
}

/** A quoted phrase without characters that break TED's query syntax. */
const phrase = (value: string) =>
  `"${value
    .replace(/["\\()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 120)}"`;

const tedDate = (day: string) => day.replaceAll('-', '');

// About ten quick requests in a row get a 429: one at a time, spaced out.
let queue: Promise<unknown> = Promise.resolve();
let last = 0;
function throttled<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(async () => {
    const wait = last + 700 - Date.now();
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    try {
      return await task();
    } finally {
      last = Date.now();
    }
  });
  queue = run.catch(() => undefined);
  return run;
}

type Raw = Record<string, unknown>;

async function post(
  query: string,
  limit: number,
  fields: readonly string[] = FIELDS,
): Promise<Raw[]> {
  for (let attempt = 0; ; attempt++) {
    const response = await throttled(() =>
      fetch(SEARCH_URL, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ query, fields, limit }),
        signal: AbortSignal.timeout(25_000),
      }),
    );
    if (response.ok) {
      const body = (await response.json()) as { notices?: Raw[] };
      return body.notices ?? [];
    }
    if ((response.status === 429 || response.status >= 500) && attempt < 2) {
      await new Promise((r) => setTimeout(r, 2000 * (attempt + 1)));
      continue;
    }
    const body = (await response.json().catch(() => ({}))) as {
      message?: string;
    };
    throw new Error(`TED: ${body.message ?? response.status}`);
  }
}

/** i18n text ({ eng: "…", fin: ["…"] }) → English if present, else the first. */
function text(value: unknown): string {
  if (typeof value === 'string') return value;
  if (!value || typeof value !== 'object') return '';
  const map = value as Record<string, unknown>;
  const lang = 'eng' in map ? 'eng' : Object.keys(map)[0];
  const v = lang ? map[lang] : undefined;
  return String((Array.isArray(v) ? v[0] : v) ?? '');
}

/** The first value of an i18n list field ({ mul: ["Tampere", …] }). */
function firstText(value: unknown): string | null {
  if (!value || typeof value !== 'object') return null;
  const list = Object.values(value as Record<string, unknown>)[0];
  const first = Array.isArray(list) ? list[0] : list;
  return typeof first === 'string' && first.trim() ? first.trim() : null;
}

function toNotice(raw: Raw): TenderNotice | null {
  const number = String(raw['publication-number'] ?? '');
  const date = String(raw['publication-date'] ?? '').slice(0, 10);
  if (!number || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const buyers = raw['buyer-name'] as Record<string, unknown> | undefined;
  const buyerList = buyers
    ? ((Object.values(buyers)[0] as unknown[] | undefined) ?? [])
    : [];
  const cpv = Array.isArray(raw['classification-cpv'])
    ? (raw['classification-cpv'] as unknown[]).map(String)
    : [];
  return {
    id: `ted:${number}`,
    kind: String(raw['notice-type'] ?? '').startsWith('pin')
      ? 'prior_info'
      : 'competition',
    title: text(raw['notice-title']),
    buyer: buyerList.slice(0, 3).map(String).join('; '),
    date,
    url: `https://ted.europa.eu/en/notice/-/detail/${number}`,
    cpv: [...new Set(cpv.map((c) => c.slice(0, 8)))],
    city: firstText(raw['buyer-city']),
    description: text(raw['description-proc']).slice(0, 400),
  };
}

export interface TedLookup {
  countries: string[];
  /** C: tenders published on or after this day. */
  from: string;
  buyer: string;
  /** Words naming the project or site, e.g. "Kaukajärvi". */
  keywords: string[];
  cpv: string[];
}

/**
 * Tender notices after C, from two queries: any notice naming the project or
 * site (proper names among the keywords, e.g. "Kaukajärvi"), and the buyer's
 * notices in the forecast's CPV divisions.
 */
export async function searchTedTenders(
  lookup: TedLookup,
): Promise<TenderNotice[]> {
  // An empty list searches every country TED covers.
  const countries = lookup.countries.map((c) => ISO3[c]).filter(Boolean);
  if (lookup.countries.length && !countries.length) return [];
  const base = [
    ...(countries.length === 1
      ? [`buyer-country=${countries[0]}`]
      : countries.length
        ? [`buyer-country IN (${countries.join(' ')})`]
        : []),
    TENDER_TYPES,
    `publication-date>=${tedDate(lookup.from)}`,
  ];

  // Proper names (capitalised) pick out a project; generic words do not.
  const names = lookup.keywords
    .map((k) => k.trim())
    .filter((k) => k.length >= 4 && /^\p{Lu}/u.test(k))
    .slice(0, 3);
  const divisions = [...new Set(lookup.cpv.map((c) => `${c.slice(0, 2)}*`))];
  const buyer = lookup.buyer.replace(/\(.*?\)/g, '').trim();

  // By name: TED's relevance order. By buyer: the newest 50 (a big buyer
  // publishes many notices; TED rejects ascending order).
  const queries: { query: string; limit: number }[] = [];
  if (names.length) {
    queries.push({
      query: [
        ...base,
        `(${names.map((k) => `FT~${phrase(k)}`).join(' OR ')})`,
      ].join(' AND '),
      limit: 25,
    });
  }
  if (buyer && divisions.length) {
    queries.push({
      query: `${[
        ...base,
        `buyer-name~${phrase(buyer)}`,
        `classification-cpv IN (${divisions.join(' ')})`,
      ].join(' AND ')} SORT BY publication-date DESC`,
      limit: 50,
    });
  }

  const found = new Map<string, TenderNotice>();
  for (const { query, limit } of queries) {
    const { value } = await cached(
      config.paths.tedCacheDir,
      `${query}|${limit}`,
      () => post(query, limit),
    );
    for (const raw of value) {
      const notice = toNotice(raw);
      if (notice && !found.has(notice.id)) found.set(notice.id, notice);
    }
  }
  return [...found.values()];
}

/** ISO-2 → TED's ISO-3 codes; unknown codes are left out. */
export const tedCountries = (codes: readonly string[]) =>
  codes
    .map((c) => ISO3[c.toUpperCase()])
    .filter((c): c is string => Boolean(c));

/** A TED notice with the fields the official-records source needs. */
export interface TedRecord extends TenderNotice {
  noticeType: string;
  /** Latest lot contract end, for award notices. */
  contractEnd: string | null;
}

/** Runs a TED expert query and returns its notices as records (cached). */
export async function tedRecords(
  query: string,
  limit: number,
): Promise<TedRecord[]> {
  const fields = [...FIELDS, 'notice-type', 'contract-duration-end-date-lot'];
  const { value } = await cached(
    config.paths.tedCacheDir,
    `records|${query}|${limit}`,
    () => post(query, limit, fields),
  );
  return value.flatMap((raw): TedRecord[] => {
    const notice = toNotice(raw);
    if (!notice) return [];
    const ends = (
      Array.isArray(raw['contract-duration-end-date-lot'])
        ? (raw['contract-duration-end-date-lot'] as unknown[])
        : []
    )
      .map((d) => String(d).slice(0, 10))
      .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
      .sort();
    return [
      {
        ...notice,
        noticeType: String(raw['notice-type'] ?? ''),
        contractEnd: ends.at(-1) ?? null,
      },
    ];
  });
}
