import type {
  Forecast,
  GeoPrecision,
  MapPlace,
  RunInput,
  Signal,
  Validation,
} from '@org/contracts';
import { geocode } from '../geo/geocode.js';
import { countryName, now } from './util.js';

// 5 · Locate: puts each forecast on the map. The names come from the run
// (the forecast's site and city, the signal's place, the matched tender's
// buyer city); OpenStreetMap turns them into coordinates. The most specific
// name that is found wins, and its level is kept as the point's precision.

interface Candidate {
  query: string;
  precision: GeoPrecision;
}

/** "Nurmijärvi (Klaukkala)" → ["Nurmijärvi (Klaukkala)", "Klaukkala", "Nurmijärvi"]. */
function variants(name: string): string[] {
  const clean = name.trim();
  if (!clean) return [];
  const inner = /\(([^)]+)\)/.exec(clean)?.[1]?.trim();
  const outer = clean.replace(/\(.*?\)/g, '').trim();
  // "Leppävirta–Kuopio" is a route: its first end comes first.
  const ends = outer.split(/\s*[–—/]\s*|\s+-\s+/);
  const first = ends.length > 1 ? ends[0]?.trim() : undefined;
  return [
    ...new Set(
      [first, clean, inner, outer].filter((v): v is string => Boolean(v)),
    ),
  ];
}

function candidates(
  forecast: Forecast,
  signal: Signal | undefined,
  validation: Validation | undefined,
  input: RunInput,
): Candidate[] {
  const list: Candidate[] = [];
  const place = forecast.place;
  if (place?.address && place.city) {
    list.push({
      query: `${place.address}, ${place.city}`,
      precision: 'address',
    });
  }
  for (const city of variants(place?.city ?? '')) {
    list.push({ query: city, precision: 'city' });
  }
  // The signal's place: "Tampere–Orivesi, Pirkanmaa" → its parts.
  const parts = (signal?.place ?? '').split(',').map((p) => p.trim());
  parts.forEach((part, i) => {
    for (const v of variants(part)) {
      list.push({ query: v, precision: i === 0 ? 'city' : 'region' });
    }
  });
  if (validation?.notice?.city) {
    list.push({ query: validation.notice.city, precision: 'city' });
  }
  for (const country of input.countries) {
    list.push({ query: countryName(country), precision: 'country' });
  }
  // A country name is never more exact than the country.
  const countryNames = new Set(
    input.countries.map((c) => countryName(c).toLowerCase()),
  );
  for (const c of list) {
    if (countryNames.has(c.query.toLowerCase())) c.precision = 'country';
  }
  const seen = new Set<string>();
  return list.filter((c) => {
    const key = c.query.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/** The map point of a forecast, or null when not even the country is found. */
export async function locateForecast(
  forecast: Forecast,
  signal: Signal | undefined,
  validation: Validation | undefined,
  input: RunInput,
): Promise<MapPlace | null> {
  for (const c of candidates(forecast, signal, validation, input)) {
    const hit = await geocode(c.query, input.countries);
    if (hit) {
      return {
        forecastId: forecast.id,
        query: c.query,
        label: hit.label,
        lat: hit.lat,
        lon: hit.lon,
        precision: c.precision,
        ts: now(),
      };
    }
  }
  return null;
}
