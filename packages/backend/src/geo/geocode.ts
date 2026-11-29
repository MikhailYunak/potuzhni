import { config } from '../config/config.js';
import { cached } from '../search/cache.js';

// Place names → coordinates with OpenStreetMap Nominatim
// (https://nominatim.org/release-docs/latest/api/Search/). Its usage policy:
// at most one request per second, an identifying User-Agent, cache the
// results, and credit OpenStreetMap (the map's attribution does).

const SEARCH_URL = 'https://nominatim.openstreetmap.org/search';
const USER_AGENT = 'POTUZHNI-prototype/0.1 (tender forecasting research)';

export interface GeoHit {
  lat: number;
  lon: number;
  /** OpenStreetMap's name for the place, shortened to its first parts. */
  label: string;
  /** OpenStreetMap's kind of place: country, state, city, village, road… */
  kind?: string;
}

// One request at a time, a little over a second apart.
let queue: Promise<unknown> = Promise.resolve();
let last = 0;
function throttled<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(async () => {
    const wait = last + 1100 - Date.now();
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

/**
 * The best match for a free-text place in the given countries (ISO-2), or
 * null when OpenStreetMap does not know it. Cached on disk, misses included.
 */
export async function geocode(
  query: string,
  countries: string[],
): Promise<GeoHit | null> {
  const text = query.trim();
  if (!text) return null;
  const url = new URL(SEARCH_URL);
  url.searchParams.set('q', text);
  url.searchParams.set('format', 'jsonv2');
  url.searchParams.set('limit', '1');
  url.searchParams.set('accept-language', 'en');
  // Settlements, regions and addresses only, not shops or car parks.
  url.searchParams.set('layer', 'address');
  if (countries.length) {
    url.searchParams.set('countrycodes', countries.join(',').toLowerCase());
  }

  // v2: answers also carry the kind of place.
  const { value } = await cached(
    config.paths.geoCacheDir,
    `${url.href}|v2`,
    () =>
      throttled(async () => {
        const response = await fetch(url, {
          headers: { 'user-agent': USER_AGENT, accept: 'application/json' },
          signal: AbortSignal.timeout(15_000),
        });
        if (!response.ok) throw new Error(`Nominatim: HTTP ${response.status}`);
        const rows = (await response.json()) as {
          lat: string;
          lon: string;
          display_name: string;
          addresstype?: string;
        }[];
        const row = rows[0];
        if (!row) return null;
        return {
          lat: Number(row.lat),
          lon: Number(row.lon),
          label: row.display_name.split(',').slice(0, 3).join(',').trim(),
          kind: row.addresstype,
        };
      }),
  );
  return value;
}
