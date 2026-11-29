import { CPV_DIVISIONS, type GeoPrecision } from '@org/contracts';

/** How exact a map point is, in words. */
export const PRECISION_LABELS: Record<GeoPrecision, string> = {
  address: 'site',
  city: 'city',
  region: 'approx. region',
  country: 'country only',
};

/** CPV divisions (first two digits of a CPV code), shared with the backend. */
export { CPV_DIVISIONS } from '@org/contracts';

export function cpvLabel(cpv: string | null | undefined): string | null {
  if (!cpv) return null;
  const division = cpv.slice(0, 2);
  return CPV_DIVISIONS[division] ?? `CPV ${division}`;
}

const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

/** Accepts YYYY-MM-DD or "YYYY-MM-DD HH:MM:SS". */
export function formatDate(value: string | null): string | null {
  if (!value) return null;
  const date = new Date(`${value.slice(0, 10)}T00:00:00Z`);
  return Number.isNaN(date.getTime()) ? null : dateFormat.format(date);
}

export function safeHttpUrl(value: string | null): string | null {
  return value && /^https?:\/\//i.test(value) ? value : null;
}
