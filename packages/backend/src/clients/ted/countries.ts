// TED uses ISO 3166-1 alpha-3 country codes (FIN); the Viran dataset uses alpha-2 (FI).
// Covers the EU, EEA, UK and Switzerland, plus the EU's own codes for Greece (EL) and the UK (UK).

const ISO2_TO_ISO3: Record<string, string> = {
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

/** The dataset's code for each TED country (GRC -> EL, as in the Viran dataset). */
const ISO3_TO_ISO2: Record<string, string> = Object.fromEntries(
  Object.entries(ISO2_TO_ISO3)
    .filter(([iso2]) => iso2 !== 'GR' && iso2 !== 'UK')
    .map(([iso2, iso3]) => [iso3, iso2]),
);

/** `FI` or `FIN` -> `FIN`. Throws on unknown codes so a typo never widens a query. */
export function toTedCountry(code: string): string {
  const upper = code.trim().toUpperCase();
  if (upper.length === 3 && ISO3_TO_ISO2[upper]) return upper;
  const iso3 = ISO2_TO_ISO3[upper];
  if (!iso3) throw new Error(`Unknown country code "${code}"`);
  return iso3;
}

/** `FIN` -> `FI` (the dataset's code). Unknown codes are returned unchanged. */
export function fromTedCountry(code: string): string {
  return ISO3_TO_ISO2[code.toUpperCase()] ?? code;
}
