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

export function fetchMapFilterOptions(): Promise<MapFilterOptions> {
  return getJson('/api/map/filters');
}

export function fetchTenderDetail(
  id: string,
  signal?: AbortSignal,
): Promise<TenderDetail> {
  return getJson(`/api/dataset/tenders/${encodeURIComponent(id)}`, signal);
}
