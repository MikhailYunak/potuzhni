const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

export type NoticeType =
  | 'prior_info'
  | 'competition'
  | 'award'
  | 'modification'
  | 'cancellation';

export type LocationPrecision = 'nuts3' | 'region' | 'country';

/** A tender as a map point (GET /api/map/tenders). */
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
  nuts: string;
  regionName: string;
  precision: LocationPrecision;
  lon: number;
  lat: number;
}

export interface MapTenderResult {
  total: number;
  items: MapTender[];
}

export interface CountBy {
  key: string;
  count: number;
}

export interface MapFilterOptions {
  total: number;
  located: number;
  countries: CountBy[];
  stages: CountBy[];
  cpvDivisions: CountBy[];
}

export interface MapFilters {
  country?: string;
  stage?: NoticeType;
  /** Two-digit CPV division. */
  cpv?: string;
  singleBid: boolean;
  endsWithinDays?: number;
}

export interface Bounds {
  west: number;
  south: number;
  east: number;
  north: number;
}

/** A tender with its history (GET /api/dataset/tenders/:id). BIGINTs arrive as strings. */
export interface TenderDetail {
  tender_id: string;
  country: string | null;
  buyer_name: string | null;
  title: string | null;
  first_published: string | null;
  last_published: string | null;
  notices: {
    notice_ref: string;
    notice_type: NoticeType;
    published_at: string | null;
    title: string | null;
    procedure_type: string | null;
    deadline: string | null;
    url: string | null;
  }[];
  awards: {
    lot_ref: string | null;
    company: string | null;
    company_country: string | null;
    value: number | string | null;
    currency: string | null;
    awarded_at: string | null;
    tenders_received: number | string | null;
  }[];
  documents: { document_id: number | string; filename: string | null }[];
}

async function getJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, { signal });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      (data as { error?: string }).error ?? `Request failed (${res.status})`,
    );
  }
  return data as T;
}

export function fetchMapTenders(
  bounds: Bounds,
  filters: MapFilters,
  signal?: AbortSignal,
): Promise<MapTenderResult> {
  const params = new URLSearchParams({
    west: bounds.west.toFixed(4),
    south: bounds.south.toFixed(4),
    east: bounds.east.toFixed(4),
    north: bounds.north.toFixed(4),
  });
  if (filters.country) params.set('country', filters.country);
  if (filters.stage) params.set('stage', filters.stage);
  if (filters.cpv) params.set('cpv', filters.cpv);
  if (filters.singleBid) params.set('singleBid', 'true');
  if (filters.endsWithinDays !== undefined) {
    params.set('endsWithinDays', String(filters.endsWithinDays));
  }
  return getJson(`/api/map/tenders?${params}`, signal);
}

/** A run's scope: tenders in these countries whose CPV starts with a prefix. */
export interface TenderScope {
  countries: string[];
  cpvPrefixes: string[];
}

export interface ScopedTenderResult {
  items: MapTender[];
  /** Matches in view, or null when only a sample could be counted. */
  total: number | null;
}

/**
 * Tenders in view for a scope. The map API filters one country and one
 * two-digit CPV division per request, so this asks once per pair and narrows
 * longer prefixes (e.g. 331) here. With such prefixes the exact total is unknown.
 */
export async function fetchScopedTenders(
  bounds: Bounds,
  scope: TenderScope,
  signal?: AbortSignal,
): Promise<ScopedTenderResult> {
  const countries = scope.countries.length ? scope.countries : [undefined];
  const divisions = [...new Set(scope.cpvPrefixes.map((p) => p.slice(0, 2)))];
  const requests = countries.flatMap((country) =>
    (divisions.length ? divisions : [undefined]).map((cpv) =>
      fetchMapTenders(bounds, { country, cpv, singleBid: false }, signal),
    ),
  );
  const results = await Promise.all(requests);

  const inScope = (t: MapTender) =>
    scope.cpvPrefixes.length === 0 ||
    scope.cpvPrefixes.some((prefix) => t.cpv?.startsWith(prefix));
  const byId = new Map<string, MapTender>();
  for (const result of results) {
    for (const tender of result.items) {
      if (inScope(tender)) byId.set(tender.id, tender);
    }
  }
  const exact = scope.cpvPrefixes.every((prefix) => prefix.length <= 2);
  return {
    items: [...byId.values()],
    total: exact ? results.reduce((sum, r) => sum + r.total, 0) : null,
  };
}

export function fetchMapFilterOptions(): Promise<MapFilterOptions> {
  return getJson('/api/map/filters');
}

export function fetchTenderDetail(
  id: string,
  signal?: AbortSignal,
): Promise<TenderDetail> {
  return getJson(`/api/dataset/tenders/${encodeURIComponent(id)}`, signal);
}
