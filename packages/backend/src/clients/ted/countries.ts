// Country codes for every ISO 3166-1 country, loaded once from a public JSON
// (no API key) and cached in memory. TED uses alpha-3 (FIN); the Viran dataset
// and agents use alpha-2 (FI).
//
// Source: https://github.com/lukes/ISO-3166-Countries-with-Regional-Codes (249 countries).
// Override with COUNTRY_CODES_URL (same JSON shape: [{ "alpha-2", "alpha-3" }]).
import { z } from 'zod';

const SOURCE_URL =
  process.env.COUNTRY_CODES_URL ??
  'https://raw.githubusercontent.com/lukes/ISO-3166-Countries-with-Regional-Codes/master/all/all.json';

// EU publications use two non-ISO alpha-2 codes. Not a country list, just aliases.
const EU_ALIASES: Record<string, string> = { EL: 'GR', UK: 'GB' };
// The Viran dataset writes Greece the EU way.
const DATASET_CODES: Record<string, string> = { GR: 'EL' };

const sourceSchema = z
  .array(
    z.object({
      'alpha-2': z.string().length(2),
      'alpha-3': z.string().length(3),
    }),
  )
  .min(200);

export interface CountryCodes {
  /** `FI`, `EL` or `FIN` -> `FIN`. Throws on unknown codes so a typo never widens a query. */
  toTed(code: string): string;
  /** `FIN` -> `FI`, `GRC` -> `EL` (dataset style). Unknown codes come back unchanged. */
  toDataset(iso3: string): string;
}

function build(rows: z.infer<typeof sourceSchema>): CountryCodes {
  const iso2To3 = new Map(rows.map((r) => [r['alpha-2'], r['alpha-3']]));
  const iso3To2 = new Map(rows.map((r) => [r['alpha-3'], r['alpha-2']]));

  return {
    toTed(code) {
      const upper = code.trim().toUpperCase();
      if (iso3To2.has(upper)) return upper;
      const iso3 = iso2To3.get(EU_ALIASES[upper] ?? upper);
      if (!iso3) throw new Error(`Unknown country code "${code}"`);
      return iso3;
    },
    toDataset(iso3) {
      const iso2 = iso3To2.get(iso3.toUpperCase());
      return iso2 ? (DATASET_CODES[iso2] ?? iso2) : iso3;
    },
  };
}

let cached: Promise<CountryCodes> | undefined;

/** Country codes, fetched on first use. A failed fetch is retried on the next call. */
export function loadCountryCodes(): Promise<CountryCodes> {
  cached ??= (async () => {
    const response = await fetch(SOURCE_URL, {
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) {
      throw new Error(
        `Country codes: HTTP ${response.status} from ${SOURCE_URL}`,
      );
    }
    return build(sourceSchema.parse(await response.json()));
  })().catch((error: unknown) => {
    cached = undefined;
    throw new Error(
      `Could not load country codes: ${(error as Error).message}`,
    );
  });
  return cached;
}

/**
 * Codes for a query. Works without the code list when every code is already
 * alpha-3, so TED search keeps working if the source is down.
 */
export async function toTedCountries(codes: string[]): Promise<string[]> {
  const upper = codes.map((c) => c.trim().toUpperCase());
  const lookup = await loadCountryCodes().catch((error: Error) => {
    if (upper.every((c) => /^[A-Z]{3}$/.test(c))) return undefined;
    throw error;
  });
  return [...new Set(lookup ? upper.map((c) => lookup.toTed(c)) : upper)];
}
