import { randomBytes } from 'node:crypto';

const DAY_MS = 86_400_000;

/** YYYY-MM-DD + n days. */
export function addDays(day: string, days: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + days * DAY_MS)
    .toISOString()
    .slice(0, 10);
}

/** YYYY-MM-DD + n months (clamped to the end of the month). */
export function addMonths(day: string, months: number): string {
  const d = new Date(`${day}T00:00:00Z`);
  const target = new Date(
    Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + months, 1),
  );
  const lastDay = new Date(
    Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0),
  ).getUTCDate();
  target.setUTCDate(Math.min(d.getUTCDate(), lastDay));
  return target.toISOString().slice(0, 10);
}

/** b − a in calendar days. */
export function daysBetween(a: string, b: string): number {
  return Math.round(
    (Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / DAY_MS,
  );
}

/**
 * A loose date ("2026-03-05", "2026-03-05T10:00:00Z", "Mar 5, 2026",
 * "5.3.2026") as YYYY-MM-DD, or null when it is not a full date.
 */
export function toIsoDate(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const text = value.trim();
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(text);
  if (iso) return valid(+iso[1], +iso[2], +iso[3]);
  const dotted = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(text);
  if (dotted) return valid(+dotted[3], +dotted[2], +dotted[1]);
  // Relative dates ("3 days ago") and bare months are not exact enough.
  if (!/\b\d{1,2}\b/.test(text) || !/\b\d{4}\b/.test(text)) return null;
  const parsed = Date.parse(`${text} UTC`);
  return Number.isNaN(parsed)
    ? null
    : new Date(parsed).toISOString().slice(0, 10);
}

function valid(y: number, m: number, d: number): string | null {
  const date = new Date(Date.UTC(y, m - 1, d));
  if (date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) return null;
  return date.toISOString().slice(0, 10);
}

export const now = () => new Date().toISOString();

/** A short sortable id with a prefix, e.g. "run-mi3k2x-4f1a". */
export function newId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${randomBytes(2).toString('hex')}`;
}

export const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

/** Runs `fn` over the items, at most `limit` at a time, keeping the order. */
export async function mapPool<T, R>(
  items: readonly T[],
  limit: number,
  fn: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const index = next++;
      results[index] = await fn(items[index] as T, index);
    }
  };
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, worker),
  );
  return results;
}

const regionNames = new Intl.DisplayNames(['en'], { type: 'region' });

/** "FI" → "Finland". */
export function countryName(code: string): string {
  try {
    return regionNames.of(code) ?? code;
  } catch {
    return code;
  }
}

/**
 * Runs `fn`, and once more after a pause if it throws: models now and then
 * return an answer that does not parse.
 */
export async function withRetry<T>(
  fn: () => Promise<T>,
  tries = 2,
): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await fn();
    } catch (error) {
      if (attempt >= tries) throw error;
      await new Promise((r) => setTimeout(r, 1000 * attempt));
    }
  }
}

/** The error message of anything thrown. */
export const errorText = (error: unknown) =>
  error instanceof Error ? error.message : String(error);
