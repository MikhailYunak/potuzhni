// Responses of the tender map API (`/api/map/*`), served by the backend's
// map reader and drawn by the frontend map.

export type NoticeType =
  | 'prior_info'
  | 'competition'
  | 'award'
  | 'modification'
  | 'cancellation';

/** How exact the location is: a NUTS3 region, a larger region, or only the country. */
export type LocationPrecision = 'nuts3' | 'region' | 'country';

/** A tender as a map point (`GET /api/map/tenders`). */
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

/** `GET /api/map/filters`: what the map can be filtered by, with counts. */
export interface MapFilterOptions {
  /** Tenders in the dataset, and how many of them could be placed on the map. */
  total: number;
  located: number;
  countries: CountBy[];
  stages: CountBy[];
  cpvDivisions: CountBy[];
}
