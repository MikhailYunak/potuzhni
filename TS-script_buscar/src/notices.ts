import { readFileSync } from 'node:fs';

export type Row = Record<string, unknown>;
export function object(value: unknown): Row {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error('Expected an object');
  return value as Row;
}
export function day(value: unknown): string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}(?:T.*)?$/.test(value))
    throw new Error('Use an ISO date');
  const stamp = value.slice(0, 10);
  if (stamp.startsWith('0000-')) throw new Error('Invalid year');
  const parsed = new Date(`${stamp}T00:00:00Z`);
  if (
    !Number.isFinite(parsed.getTime()) ||
    parsed.toISOString().slice(0, 10) !== stamp
  )
    throw new Error('Invalid date');
  return stamp;
}
export const daysBetween = (a: string, b: string): number =>
  (Date.parse(b) - Date.parse(a)) / 86400000;
export const addDays = (stamp: string, count: number): string =>
  day(new Date(Date.parse(day(stamp)) + count * 86400000).toISOString());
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
function required(row: Row, key: string): string {
  const value = row[key];
  if (typeof value !== 'string' || !value.trim() || value.length > 2000)
    throw new Error(`Missing or invalid field: ${key}`);
  return value.trim();
}
function evidence(value: unknown): string {
  if (value == null) return '';
  if (typeof value !== 'string') throw new Error('Evidence must be text');
  return value.slice(0, 4000);
}
export interface Notice {
  source: string;
  notice_ref: string;
  tender_id: string;
  buyer_id: string;
  buyer_name: string;
  country: string;
  title: string;
  notice_type: string;
  url: string;
  published_at: string;
  cpv_codes: string[];
  demo: boolean;
  contract_end: string | null;
  end_date_evidence: string;
  prior_info_kind: string;
  prior_info_evidence: string;
  tenders_received: number | null;
  value: number | null;
  currency: string | null;
  value_evidence: string;
}
export type KeyedNotice = Notice & { _key: string };
export function normalize(input: unknown): Notice {
  const row = object(input);
  const core = Object.fromEntries(
    [
      'source',
      'notice_ref',
      'tender_id',
      'buyer_id',
      'buyer_name',
      'country',
      'title',
      'notice_type',
    ].map((k) => [k, required(row, k)]),
  );
  if (
    ![
      'award',
      'competition',
      'prior_info',
      'modification',
      'cancellation',
    ].includes(core.notice_type)
  )
    throw new Error('Unknown notice_type');
  if (
    !Array.isArray(row.cpv_codes) ||
    !row.cpv_codes.length ||
    row.cpv_codes.some(
      (c) => typeof c !== 'string' || !/^\d{8}(?:-\d)?$/.test(c),
    )
  )
    throw new Error('Use full 8-digit CPV codes');
  const published = day(row.published_at);
  const end = row.contract_end ? day(row.contract_end) : null;
  const endEvidence = evidence(row.end_date_evidence);
  if (end && (end <= published || !endEvidence.trim()))
    throw new Error('A future contract end needs evidence');
  const kind = row.prior_info_kind ?? 'unknown';
  const priorEvidence = evidence(row.prior_info_evidence);
  if (
    !['unknown', 'planned_competition', 'direct_award'].includes(String(kind))
  )
    throw new Error('Unknown prior_info_kind');
  if (kind === 'planned_competition' && !priorEvidence.trim())
    throw new Error('A plan needs evidence');
  const demo = row.demo ?? false;
  if (typeof demo !== 'boolean') throw new Error('demo must be boolean');
  const bids = row.tenders_received ?? null;
  if (
    bids !== null &&
    (typeof bids !== 'number' || !Number.isSafeInteger(bids) || bids < 0)
  )
    throw new Error('Invalid bid count');
  const value = row.value ?? null;
  if (
    value !== null &&
    (typeof value !== 'number' || !Number.isFinite(value) || value < 0)
  )
    throw new Error('Invalid value');
  const currency =
    row.currency == null ? null : required(row, 'currency').toUpperCase();
  if (currency !== null && !/^[A-Z]{3}$/.test(currency))
    throw new Error('Invalid currency');
  return {
    source: core.source,
    notice_ref: core.notice_ref,
    tender_id: core.tender_id,
    buyer_id: core.buyer_id,
    buyer_name: core.buyer_name,
    country: core.country.toUpperCase(),
    title: core.title,
    notice_type: core.notice_type,
    url: publicLink(row.url),
    published_at: published,
    cpv_codes: [
      ...new Set((row.cpv_codes as string[]).map((c) => c.slice(0, 8))),
    ].sort(),
    demo,
    contract_end: end,
    end_date_evidence: endEvidence,
    prior_info_kind: String(kind),
    prior_info_evidence: priorEvidence,
    tenders_received: bids as number | null,
    value: value as number | null,
    currency,
    value_evidence: evidence(row.value_evidence),
  };
}
export function readJson(path: string): unknown {
  return JSON.parse(readFileSync(path, 'utf8').replace(/^\uFEFF/, ''));
}
export function readNotices(path: string): Notice[] {
  const input = path.toLowerCase().endsWith('.jsonl')
    ? readFileSync(path, 'utf8')
        .replace(/^\uFEFF/, '')
        .split(/\r?\n/)
        .filter((s) => s.trim())
        .map((s) => JSON.parse(s))
    : readJson(path);
  if (!Array.isArray(input))
    throw new Error('Input must be a JSON array or JSONL');
  return input.map(normalize);
}
