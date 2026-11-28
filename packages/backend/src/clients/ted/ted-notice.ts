// Turns TED's raw field map into a compact, typed notice.
// Raw shapes seen on the live API:
//   numbers as strings ("20000000"), dates with a zone ("2026-12-11Z", "2026-11-27+01:00"),
//   per-lot arrays (["36"]), i18n text as { eng: "...", fin: "..." } or { fin: ["..."] }.
import type { CountryCodes } from './countries.js';
import type { TedRawNotice } from './ted-client.js';

/** Fields requested for every search (28 fields: up to 250 notices per page fits the 10k cap). */
export const TED_NOTICE_FIELDS = [
  'publication-number',
  'publication-date',
  'notice-type',
  'form-type',
  'procedure-identifier',
  'notice-title',
  'title-proc',
  'description-proc',
  'buyer-name',
  'buyer-country',
  'main-classification-proc',
  'classification-cpv',
  'procedure-type',
  'contract-nature',
  'estimated-value-proc',
  'estimated-value-cur-proc',
  'estimated-value-lot',
  'deadline-receipt-tender-date-lot',
  'contract-duration-end-date-lot',
  'duration-period-value-lot',
  'duration-period-unit-lot',
  'renewal-maximum-lot',
  'framework-agreement-lot',
  'winner-name',
  'result-value-notice',
  'result-value-cur-notice',
  'received-submissions-type-code',
  'received-submissions-type-val',
] as const;

export interface TedNotice {
  /** TED id, e.g. `825248-2026`. Cite this. */
  publicationNumber: string;
  /** YYYY-MM-DD */
  publicationDate: string | null;
  /** e.g. pin-only, cn-standard, can-standard */
  noticeType: string | null;
  /** planning | competition | result | ... */
  formType: string | null;
  /** Links all notices of one procedure. */
  procedureId: string | null;
  title: string | null;
  description: string | null;
  buyerName: string | null;
  /** ISO-2, as in the Viran dataset (FI). */
  buyerCountry: string | null;
  /** Main CPV first, then the others. */
  cpv: string[];
  procedureType: string | null;
  contractNature: string | null;
  estimatedValue: number | null;
  currency: string | null;
  /** Earliest lot deadline for tenders (YYYY-MM-DD). */
  tenderDeadline: string | null;
  /** Latest lot contract end date (YYYY-MM-DD). */
  contractEnd: string | null;
  /** Lot durations, e.g. ["36 MONTH"]. */
  durations: string[];
  /** Highest number of renewals allowed on any lot. */
  maxRenewals: number | null;
  framework: boolean;
  /** Award notices only. */
  winners: string[];
  awardedValue: number | null;
  /** Tenders received per lot (award notices). A 1 means a single bid. */
  tendersReceived: number[];
  url: string;
  pdfUrl: string;
}

const PREFERRED_LANGS = ['eng', 'ENG'];

const asArray = (value: unknown): unknown[] =>
  value === undefined || value === null
    ? []
    : Array.isArray(value)
      ? value
      : [value];

const str = (value: unknown): string | null => {
  const first = asArray(value)[0];
  return typeof first === 'string' && first.trim() ? first.trim() : null;
};

const num = (value: unknown): number | null => {
  const first = asArray(value)[0];
  const n = typeof first === 'number' ? first : Number(first);
  return first !== undefined &&
    first !== null &&
    first !== '' &&
    Number.isFinite(n)
    ? n
    : null;
};

const day = (value: unknown): string | null => {
  const s = typeof value === 'string' ? value.slice(0, 10) : null;
  return s && /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : null;
};

const days = (value: unknown): string[] =>
  asArray(value)
    .map(day)
    .filter((d): d is string => d !== null)
    .sort();

/** i18n field -> one string: English if present, else the first language. */
function i18n(value: unknown): string | null {
  if (typeof value === 'string') return value;
  if (!value || typeof value !== 'object') return null;
  const map = value as Record<string, unknown>;
  const lang = PREFERRED_LANGS.find((l) => l in map) ?? Object.keys(map)[0];
  return lang ? str(map[lang]) : null;
}

function i18nList(value: unknown): string[] {
  if (!value || typeof value !== 'object') return [];
  const map = value as Record<string, unknown>;
  const lang = PREFERRED_LANGS.find((l) => l in map) ?? Object.keys(map)[0];
  return lang
    ? asArray(map[lang]).filter((v): v is string => typeof v === 'string')
    : [];
}

const unique = <T>(values: T[]) => [...new Set(values)];

export function noticeUrl(publicationNumber: string): string {
  return `https://ted.europa.eu/en/notice/-/detail/${publicationNumber}`;
}

export function noticePdfUrl(publicationNumber: string): string {
  return `https://ted.europa.eu/en/notice/${publicationNumber}/pdf`;
}

/** `countries` converts the buyer country to the dataset's ISO-2; without it TED's ISO-3 is kept. */
export function normalizeTedNotice(
  raw: TedRawNotice,
  countries?: CountryCodes,
): TedNotice {
  const publicationNumber = String(raw['publication-number'] ?? '');

  const codes = asArray(raw['received-submissions-type-code']);
  const counts = asArray(raw['received-submissions-type-val']);
  const tendersReceived = codes
    .map((code, i) => (code === 'tenders' ? num(counts[i]) : null))
    .filter((n): n is number => n !== null);

  const durationValues = asArray(raw['duration-period-value-lot']);
  const durationUnits = asArray(raw['duration-period-unit-lot']);
  const durations = unique(
    durationValues.map((v, i) => `${v} ${durationUnits[i] ?? ''}`.trim()),
  );

  const renewals = asArray(raw['renewal-maximum-lot'])
    .map(num)
    .filter((n): n is number => n !== null);

  const lotValues = asArray(raw['estimated-value-lot'])
    .map(num)
    .filter((n): n is number => n !== null);

  const description = i18n(raw['description-proc']);
  const country = str(raw['buyer-country']);

  return {
    publicationNumber,
    publicationDate: day(raw['publication-date']),
    noticeType: str(raw['notice-type']),
    formType: str(raw['form-type']),
    procedureId: str(raw['procedure-identifier']),
    title: i18n(raw['notice-title']) ?? i18n(raw['title-proc']),
    description:
      description && description.length > 600
        ? `${description.slice(0, 600)}…`
        : description,
    buyerName: i18nList(raw['buyer-name'])[0] ?? null,
    buyerCountry: country ? (countries?.toDataset(country) ?? country) : null,
    cpv: unique(
      [
        ...asArray(raw['main-classification-proc']),
        ...asArray(raw['classification-cpv']),
      ].filter((v): v is string => typeof v === 'string'),
    ),
    procedureType: str(raw['procedure-type']),
    contractNature: str(raw['contract-nature']),
    estimatedValue:
      num(raw['estimated-value-proc']) ??
      (lotValues.length ? lotValues.reduce((a, b) => a + b, 0) : null),
    currency:
      str(raw['estimated-value-cur-proc']) ??
      str(raw['result-value-cur-notice']),
    tenderDeadline: days(raw['deadline-receipt-tender-date-lot'])[0] ?? null,
    contractEnd: days(raw['contract-duration-end-date-lot']).at(-1) ?? null,
    durations,
    maxRenewals: renewals.length ? Math.max(...renewals) : null,
    framework: asArray(raw['framework-agreement-lot']).some(
      (v) => typeof v === 'string' && v !== 'none',
    ),
    winners: unique(i18nList(raw['winner-name'])),
    awardedValue: num(raw['result-value-notice']),
    tendersReceived,
    url: raw.links?.html?.ENG ?? noticeUrl(publicationNumber),
    pdfUrl: raw.links?.pdf?.ENG ?? noticePdfUrl(publicationNumber),
  };
}
