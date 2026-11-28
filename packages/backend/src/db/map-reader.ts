import { NUTS_CENTROIDS } from './nuts-centroids.js';
import { queryRows } from './dataset-db.js';

// Tenders as map points. The dataset has NUTS region codes but no coordinates,
// so each tender sits at its region's label point (Eurostat GISCO), spread a
// little so tenders of one region do not stack. Points are loaded once and kept
// in memory: ~12k small objects, filtered and ranked per request.

export type NoticeType =
  | 'prior_info'
  | 'competition'
  | 'award'
  | 'modification'
  | 'cancellation';

/** How exact the location is: a NUTS3 region, a larger region, or only the country. */
export type LocationPrecision = 'nuts3' | 'region' | 'country';

export interface MapTender {
  id: string;
  title: string | null;
  buyerName: string | null;
  country: string | null;
  latestType: NoticeType;
  lastPublished: string | null;
  cpv: string | null;
  value: number | null;
  currency: string | null;
  contractEnd: string | null;
  minBids: number | null;
  /** NUTS code the point was placed on, and that region's name. */
  nuts: string;
  regionName: string;
  precision: LocationPrecision;
  lon: number;
  lat: number;
}

export interface MapTenderQuery {
  west: number;
  south: number;
  east: number;
  north: number;
  limit: number;
  country?: string;
  stage?: NoticeType;
  /** CPV division, the first two digits (e.g. "33" = medical equipment). */
  cpvDivision?: string;
  singleBid?: boolean;
  /** Only tenders whose contract ends between today and today + N days. */
  endsWithinDays?: number;
}

export interface MapTenderResult {
  /** Tenders matching the filters inside the bounds. */
  total: number;
  /** The highest-priority `limit` of them. */
  items: MapTender[];
}

export interface CountBy {
  key: string;
  count: number;
}

export interface MapFilters {
  /** Tenders in the dataset, and how many of them could be placed on the map. */
  total: number;
  located: number;
  countries: CountBy[];
  stages: CountBy[];
  cpvDivisions: CountBy[];
}

// The dataset uses ISO country codes; NUTS uses EL for Greece and UK for the UK.
const NUTS_COUNTRY: Record<string, string> = { GR: 'EL', GB: 'UK' };

// Max spread around the label point, in degrees of latitude.
const SPREAD: Record<LocationPrecision, number> = {
  nuts3: 0.06,
  region: 0.2,
  country: 0.45,
};

/**
 * Deterministic 0..1 from a string, so a tender keeps its spot. FNV-1a plus the
 * murmur3 finalizer: without it, inputs that differ only in the last character
 * give correlated outputs, and the points line up on a spiral.
 */
function hash01(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return (h >>> 0) / 0xffffffff;
}

function locate(nuts: string | null, country: string | null) {
  const candidates: string[] = [];
  if (nuts) {
    for (let len = nuts.length; len >= 2; len--) {
      candidates.push(nuts.slice(0, len));
    }
  }
  if (country) {
    candidates.push(NUTS_COUNTRY[country] ?? country);
  }
  for (const code of candidates) {
    const hit = NUTS_CENTROIDS[code];
    if (hit) {
      const precision: LocationPrecision =
        code.length >= 5 ? 'nuts3' : code.length === 2 ? 'country' : 'region';
      return { code, hit, precision };
    }
  }
  return null;
}

function spread(
  id: string,
  lon: number,
  lat: number,
  precision: LocationPrecision,
) {
  // Uniform over a disc; longitude stretched so the disc looks round on the map.
  const r = SPREAD[precision] * Math.sqrt(hash01(`${id}:r`));
  const angle = 2 * Math.PI * hash01(`${id}:a`);
  return {
    lon: lon + (r * Math.cos(angle)) / Math.cos((lat * Math.PI) / 180),
    lat: lat + r * Math.sin(angle),
  };
}

const POINTS_SQL = `
  WITH t AS (
    SELECT tender_id AS id,
      arg_max(title, published_at) AS title,
      arg_max(buyer_name, published_at) FILTER (WHERE buyer_name IS NOT NULL) AS "buyerName",
      arg_max(country, published_at) AS country,
      arg_max(notice_type, published_at) AS "latestType",
      max(published_at)::DATE::VARCHAR AS "lastPublished",
      arg_max(nuts_codes[1], length(nuts_codes[1])) FILTER (WHERE len(nuts_codes) > 0) AS nuts,
      arg_max(cpv_codes[1], published_at) FILTER (WHERE len(cpv_codes) > 0) AS cpv,
      max(value) AS value,
      arg_max(currency, value) AS currency
    FROM notices
    GROUP BY tender_id),
  e AS (
    SELECT tender_id AS id,
      max(coalesce(contract_end, contract_start + contract_duration_days::INTEGER))::VARCHAR AS "contractEnd"
    FROM lots
    GROUP BY tender_id),
  b AS (
    SELECT tender_id AS id, min(tenders_received)::INTEGER AS "minBids"
    FROM awards
    GROUP BY tender_id)
  SELECT t.*, e."contractEnd", b."minBids"
  FROM t LEFT JOIN e USING (id) LEFT JOIN b USING (id)`;

interface PointRow {
  id: string;
  title: string | null;
  buyerName: string | null;
  country: string | null;
  latestType: NoticeType;
  lastPublished: string | null;
  nuts: string | null;
  cpv: string | null;
  value: number | string | null;
  currency: string | null;
  contractEnd: string | null;
  minBids: number | null;
}

interface PointStore {
  total: number;
  /** Located points, highest priority first (see `rank`). */
  points: MapTender[];
  rankedFor: string;
}

let storePromise: Promise<PointStore> | undefined;

const today = () => new Date().toISOString().slice(0, 10);

/**
 * Priority until the forecast score exists: contracts that end soonest first
 * (the buyer must tender again), then the most recently active tenders.
 */
function rank(points: MapTender[], day: string): void {
  points.sort((a, b) => {
    const aUpcoming = a.contractEnd !== null && a.contractEnd >= day;
    const bUpcoming = b.contractEnd !== null && b.contractEnd >= day;
    if (aUpcoming !== bUpcoming) return aUpcoming ? -1 : 1;
    if (aUpcoming && bUpcoming && a.contractEnd !== b.contractEnd) {
      return (a.contractEnd as string) < (b.contractEnd as string) ? -1 : 1;
    }
    const byRecent = (b.lastPublished ?? '').localeCompare(
      a.lastPublished ?? '',
    );
    return byRecent !== 0 ? byRecent : a.id.localeCompare(b.id);
  });
}

async function loadStore(): Promise<PointStore> {
  const rows = (await queryRows(POINTS_SQL)) as unknown as PointRow[];
  const points: MapTender[] = [];
  for (const row of rows) {
    const place = locate(row.nuts, row.country);
    if (!place) continue;
    const [lon, lat, regionName] = place.hit;
    points.push({
      ...row,
      value: typeof row.value === 'number' ? row.value : null,
      nuts: place.code,
      regionName,
      precision: place.precision,
      ...spread(row.id, lon, lat, place.precision),
    });
  }
  const day = today();
  rank(points, day);
  return { total: rows.length, points, rankedFor: day };
}

async function getStore(): Promise<PointStore> {
  storePromise ??= loadStore().catch((error) => {
    storePromise = undefined;
    throw error;
  });
  const store = await storePromise;
  const day = today();
  if (store.rankedFor !== day) {
    rank(store.points, day);
    store.rankedFor = day;
  }
  return store;
}

function addDays(day: string, days: number): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export async function getMapTenders(
  query: MapTenderQuery,
): Promise<MapTenderResult> {
  const { points } = await getStore();
  const day = today();
  const endBy =
    query.endsWithinDays === undefined
      ? undefined
      : addDays(day, query.endsWithinDays);
  // A view that crosses the antimeridian has west > east.
  const inLon =
    query.west <= query.east
      ? (lon: number) => lon >= query.west && lon <= query.east
      : (lon: number) => lon >= query.west || lon <= query.east;

  const items: MapTender[] = [];
  let total = 0;
  for (const p of points) {
    if (p.lat < query.south || p.lat > query.north || !inLon(p.lon)) continue;
    if (query.country && p.country !== query.country) continue;
    if (query.stage && p.latestType !== query.stage) continue;
    if (query.cpvDivision && !p.cpv?.startsWith(query.cpvDivision)) continue;
    if (query.singleBid && p.minBids !== 1) continue;
    if (
      endBy &&
      (p.contractEnd === null || p.contractEnd < day || p.contractEnd > endBy)
    ) {
      continue;
    }
    total++;
    // Points are already ranked, so the first `limit` matches are the top ones.
    if (items.length < query.limit) items.push(p);
  }
  return { total, items };
}

function countBy(points: MapTender[], key: (p: MapTender) => string | null) {
  const counts = new Map<string, number>();
  for (const p of points) {
    const k = key(p);
    if (k) counts.set(k, (counts.get(k) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([k, count]) => ({ key: k, count }))
    .sort((a, b) => b.count - a.count || a.key.localeCompare(b.key));
}

export async function getMapFilters(): Promise<MapFilters> {
  const { total, points } = await getStore();
  return {
    total,
    located: points.length,
    countries: countBy(points, (p) => p.country),
    stages: countBy(points, (p) => p.latestType),
    cpvDivisions: countBy(points, (p) => p.cpv?.slice(0, 2) ?? null),
  };
}
