import type { LocationPrecision, NoticeType } from '@/lib/map-api';

export const STAGE_LABELS: Record<NoticeType, string> = {
  prior_info: 'Planned (PIN)',
  competition: 'Open call',
  award: 'Awarded',
  modification: 'Modified',
  cancellation: 'Cancelled',
};

export const PRECISION_LABELS: Record<LocationPrecision, string> = {
  nuts3: 'region',
  region: 'approx. region',
  country: 'country only',
};

/** CPV divisions (first two digits of a CPV code). */
export const CPV_DIVISIONS: Record<string, string> = {
  '03': 'Agriculture & farming products',
  '09': 'Fuels, electricity & energy',
  '14': 'Mining & minerals',
  '15': 'Food & beverages',
  '16': 'Agricultural machinery',
  '18': 'Clothing & footwear',
  '19': 'Leather & textiles',
  '22': 'Printed matter',
  '24': 'Chemical products',
  '30': 'Office & computing equipment',
  '31': 'Electrical machinery',
  '32': 'Radio, TV & telecom equipment',
  '33': 'Medical equipment & pharma',
  '34': 'Transport equipment',
  '35': 'Security & defence equipment',
  '37': 'Sports goods & instruments',
  '38': 'Laboratory & precision equipment',
  '39': 'Furniture & furnishings',
  '41': 'Water',
  '42': 'Industrial machinery',
  '43': 'Mining & construction machinery',
  '44': 'Construction materials',
  '45': 'Construction work',
  '48': 'Software',
  '50': 'Repair & maintenance',
  '51': 'Installation services',
  '55': 'Hotel & catering',
  '60': 'Transport services',
  '63': 'Logistics & travel services',
  '64': 'Postal & telecom services',
  '65': 'Utilities',
  '66': 'Financial & insurance',
  '70': 'Real estate',
  '71': 'Architecture & engineering',
  '72': 'IT services',
  '73': 'Research & development',
  '75': 'Public administration',
  '76': 'Oil & gas services',
  '77': 'Agricultural & forestry services',
  '79': 'Business services',
  '80': 'Education & training',
  '85': 'Health & social work',
  '90': 'Waste, cleaning & environment',
  '92': 'Recreation, culture & sport',
  '98': 'Other community services',
};

export function cpvLabel(cpv: string | null): string | null {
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

export function formatMoney(
  value: number | string | null,
  currency: string | null,
): string | null {
  const amount = typeof value === 'string' ? Number(value) : value;
  if (amount === null || !Number.isFinite(amount)) return null;
  try {
    return new Intl.NumberFormat('en', {
      style: 'currency',
      currency: currency ?? 'EUR',
      notation: 'compact',
      maximumFractionDigits: 1,
    }).format(amount);
  } catch {
    // Unknown currency code in the source data.
    return `${new Intl.NumberFormat('en', { notation: 'compact' }).format(amount)} ${currency ?? ''}`.trim();
  }
}

/** Whole days from today to a YYYY-MM-DD date (negative if in the past). */
export function daysUntil(value: string | null): number | null {
  if (!value) return null;
  const target = Date.parse(`${value.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(target)) return null;
  const today = Date.parse(
    `${new Date().toISOString().slice(0, 10)}T00:00:00Z`,
  );
  return Math.round((target - today) / 86_400_000);
}

export function safeHttpUrl(value: string | null): string | null {
  return value && /^https?:\/\//i.test(value) ? value : null;
}
