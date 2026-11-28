// Builds TED expert queries from structured filters, so callers (and agents)
// never hand-write the syntax. Verified against the live API:
//   field=value, field IN (a b), field~"phrase", FT~"phrase" (full text),
//   48* (prefix), NOT, AND/OR, ( ), >= / <= on dates as YYYYMMDD or today(-N),
//   SORT BY <field> DESC   (ASC is rejected; omit SORT BY for relevance order).
import { toTedCountries } from './countries.js';

/** Common TED notice types (eForms `notice-type`). A trailing `*` matches a family. */
export const TED_NOTICE_TYPES = {
  /** Prior information notices: the earliest signal of a future tender. */
  planning: ['pin*'],
  /** Calls for competition: the tender is open. */
  competition: ['cn-standard', 'cn-social', 'cn-desg'],
  /** Contract award notices: who won, value, bids, contract end. */
  award: ['can-standard', 'can-social', 'can-desg'],
} as const;

export type TedStage = keyof typeof TED_NOTICE_TYPES;

export interface TedFilters {
  /** Full-text search over the whole notice. */
  text?: string;
  /** Words in the notice title. */
  titleText?: string;
  /** Buyer name contains this text. */
  buyerName?: string;
  /** Buyer countries, any ISO 3166-1 country: ISO-2 (FI, US) or ISO-3 (FIN, USA). EL/UK work too. */
  countries?: string[];
  /** CPV codes; fewer than 8 digits is a prefix (`48` = software, `3311` = medical devices). */
  cpv?: string[];
  /** Notice stages; expanded with TED_NOTICE_TYPES. */
  stages?: TedStage[];
  /** Raw `notice-type` values, e.g. `can-modif`, `veat`. */
  noticeTypes?: string[];
  /** Published on or after (YYYY-MM-DD). */
  publishedFrom?: string;
  /** Published on or before (YYYY-MM-DD). */
  publishedTo?: string;
  /** Published in the last N days (overrides publishedFrom). */
  publishedLastDays?: number;
  /** Tender submission deadline range (YYYY-MM-DD, or `today`). */
  deadlineFrom?: string;
  deadlineTo?: string;
  /** Contract end date range (YYYY-MM-DD): contracts ending here will be re-tendered. */
  contractEndFrom?: string;
  contractEndTo?: string;
  /** Newest first (default true). False keeps TED's relevance order. */
  newestFirst?: boolean;
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** YYYY-MM-DD -> YYYYMMDD; `today` -> today(). */
export function tedDate(value: string): string {
  if (value === 'today') return 'today()';
  if (!DATE.test(value))
    throw new Error(`Invalid date "${value}", use YYYY-MM-DD`);
  return value.replaceAll('-', '');
}

/** A quoted phrase with characters that would break the query removed. */
export function tedPhrase(value: string): string {
  const clean = value
    .replace(/["\\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 200);
  if (!clean) throw new Error('Empty search text');
  return `"${clean}"`;
}

function cpvTerm(code: string): string {
  const digits = code.trim().replace(/-\d$/, ''); // drop the CPV check digit ("48000000-8")
  if (!/^\d{2,8}$/.test(digits)) throw new Error(`Invalid CPV code "${code}"`);
  // Trailing zeros are hierarchy padding: 48000000 means "anything under 48".
  const prefix = digits.length === 8 ? digits.replace(/0+$/, '') : digits;
  return prefix.length >= 8 ? prefix : `${prefix.padEnd(2, '0')}*`;
}

function noticeTypeTerm(type: string): string {
  if (!/^[a-z][a-z-]*\*?$/.test(type))
    throw new Error(`Invalid notice type "${type}"`);
  return type;
}

const inList = (field: string, values: string[]) =>
  values.length === 1
    ? `${field}=${values[0]}`
    : `${field} IN (${values.join(' ')})`;

function range(field: string, from?: string, to?: string): string[] {
  const parts: string[] = [];
  if (from) parts.push(`${field}>=${tedDate(from)}`);
  if (to) parts.push(`${field}<=${tedDate(to)}`);
  return parts;
}

/** Structured filters -> TED expert query. Throws on invalid values. */
export async function buildTedQuery(filters: TedFilters): Promise<string> {
  const parts: string[] = [];

  if (filters.text) parts.push(`FT~${tedPhrase(filters.text)}`);
  if (filters.titleText)
    parts.push(`notice-title~${tedPhrase(filters.titleText)}`);
  if (filters.buyerName)
    parts.push(`buyer-name~${tedPhrase(filters.buyerName)}`);
  if (filters.countries?.length) {
    parts.push(
      inList('buyer-country', await toTedCountries(filters.countries)),
    );
  }
  if (filters.cpv?.length) {
    parts.push(
      inList('classification-cpv', [...new Set(filters.cpv.map(cpvTerm))]),
    );
  }

  const types = new Set<string>();
  for (const stage of filters.stages ?? []) {
    for (const type of TED_NOTICE_TYPES[stage]) types.add(type);
  }
  for (const type of filters.noticeTypes ?? []) types.add(noticeTypeTerm(type));
  if (types.size) parts.push(inList('notice-type', [...types]));

  if (filters.publishedLastDays !== undefined) {
    const days = Math.trunc(filters.publishedLastDays);
    if (days < 0) throw new Error('publishedLastDays must be ≥ 0');
    parts.push(`publication-date>=today(-${days})`);
    parts.push(...range('publication-date', undefined, filters.publishedTo));
  } else {
    parts.push(
      ...range('publication-date', filters.publishedFrom, filters.publishedTo),
    );
  }
  parts.push(
    ...range(
      'deadline-receipt-tender-date-lot',
      filters.deadlineFrom,
      filters.deadlineTo,
    ),
  );
  parts.push(
    ...range(
      'contract-duration-end-date-lot',
      filters.contractEndFrom,
      filters.contractEndTo,
    ),
  );

  if (parts.length === 0) throw new Error('Give at least one TED filter');
  const query = parts.join(' AND ');
  return filters.newestFirst === false
    ? query
    : `${query} SORT BY publication-date DESC`;
}
