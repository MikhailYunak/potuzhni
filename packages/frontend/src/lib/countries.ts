const regionNames = new Intl.DisplayNames(['en'], { type: 'region' });

// NUTS uses EL for Greece and UK for the United Kingdom.
const ISO_CODE: Record<string, string> = { EL: 'GR', UK: 'GB' };

export function countryName(code: string): string {
  try {
    return regionNames.of(ISO_CODE[code] ?? code) ?? code;
  } catch {
    return code;
  }
}

/** Used when the dataset's country list cannot be loaded. */
export const FALLBACK_COUNTRIES = [
  'FI',
  'SE',
  'DE',
  'NO',
  'DK',
  'EE',
  'LV',
  'LT',
  'PL',
  'NL',
  'BE',
  'FR',
  'ES',
  'IT',
  'AT',
  'IE',
  'PT',
  'CZ',
];
