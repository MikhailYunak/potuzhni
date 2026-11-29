import type {
  Favorite,
  Forecast,
  Hypothesis,
  MapPlace,
  Signal,
  Validation,
  Verdict,
} from '@org/contracts';
import type { RunRecords } from './use-run';

/** One forecast on the map, with the chain behind it. */
export interface ResultPoint {
  /** The forecast id. */
  id: string;
  forecast: Forecast;
  signal: Signal | undefined;
  hypothesis: Hypothesis | undefined;
  validation: Validation | undefined;
  place: MapPlace;
  /** Where the marker is drawn: the place, nudged apart from same-spot ones. */
  lat: number;
  lon: number;
}

/** Marker colours by verdict, checked for contrast on the dark basemap. */
export const VERDICT_COLORS: Record<Verdict | 'pending', string> = {
  hit: '#34d399',
  early: '#fbbf24',
  late: '#fbbf24',
  no_match: '#9ca3af',
  before_c: '#6b7280',
  not_due: '#38bdf8',
  no_coverage: '#6b7280',
  pending: '#a78bfa',
};

/** The forecasts that have a map place, ready for the map. */
export function resultPoints(records: RunRecords): ResultPoint[] {
  const forecasts = new Map(records.forecasts.map((f) => [f.id, f]));
  const signals = new Map(
    records.research.flatMap((r) => r.signals).map((s) => [s.id, s]),
  );
  const hypotheses = new Map(records.hypotheses.map((h) => [h.id, h]));
  const validations = new Map(
    records.validations.map((v) => [v.forecastId, v]),
  );
  // Several projects in one city would hide each other: spread them in a ring.
  const atSpot = new Map<string, number>();

  return records.places.flatMap((place) => {
    const forecast = forecasts.get(place.forecastId);
    if (!forecast) return [];
    const spot = `${place.lat.toFixed(3)},${place.lon.toFixed(3)}`;
    const n = atSpot.get(spot) ?? 0;
    atSpot.set(spot, n + 1);
    const angle = n * 2.4;
    const radius = n ? 0.012 * Math.sqrt(n) : 0;
    return [
      {
        id: forecast.id,
        forecast,
        signal: signals.get(forecast.signalId),
        hypothesis: hypotheses.get(forecast.hypothesisId),
        validation: validations.get(forecast.id),
        place,
        lat: place.lat + radius * Math.sin(angle),
        lon: place.lon + radius * Math.cos(angle) * 2,
      },
    ];
  });
}

/** Points from saved favorites; the point id is the favorite id. */
export function favoritePoints(favorites: readonly Favorite[]): ResultPoint[] {
  const atSpot = new Map<string, number>();
  return favorites.flatMap((fav) => {
    if (!fav.place) return [];
    const { place } = fav;
    const spot = `${place.lat.toFixed(3)},${place.lon.toFixed(3)}`;
    const n = atSpot.get(spot) ?? 0;
    atSpot.set(spot, n + 1);
    const angle = n * 2.4;
    const radius = n ? 0.012 * Math.sqrt(n) : 0;
    return [
      {
        id: fav.id,
        forecast: fav.forecast,
        signal: fav.signal ?? undefined,
        hypothesis: fav.hypothesis ?? undefined,
        validation: fav.validation ?? undefined,
        place,
        lat: place.lat + radius * Math.sin(angle),
        lon: place.lon + radius * Math.cos(angle) * 2,
      },
    ];
  });
}
