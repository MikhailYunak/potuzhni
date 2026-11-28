import 'maplibre-gl/dist/maplibre-gl.css';
import {
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import MapGL, {
  AttributionControl,
  Layer,
  type MapLayerMouseEvent,
  type MapRef,
  NavigationControl,
  Source,
} from 'react-map-gl/maplibre';
import { toast } from 'sonner';
import {
  fetchScopedTenders,
  type MapTender,
  type ScopedTenderResult,
  type TenderScope,
} from '@/lib/map-api';
import { TenderSidebar } from './tender-sidebar';
import { TenderTooltip } from './tender-tooltip';

// Free dark basemap, no API key (© OpenStreetMap contributors © CARTO).
const MAP_STYLE =
  'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json';

interface ViewState {
  longitude: number;
  latitude: number;
  zoom: number;
}

// Where a single-country run opens. Helsinki is nudged north so the
// Helsinki-Uusimaa region point (north of the city) is not under the top bar.
const COUNTRY_VIEWS: Record<string, ViewState> = {
  FI: { longitude: 24.9, latitude: 60.26, zoom: 9 },
  SE: { longitude: 18.07, latitude: 59.4, zoom: 7 },
  DE: { longitude: 10.45, latitude: 51.2, zoom: 5.4 },
};
const EUROPE: ViewState = { longitude: 15, latitude: 54, zoom: 3.6 };

// Point colour checked for contrast on the basemap's land (#0e0e0e) and water (#2c353c).
const POINT_COLOR = '#9a77f7';
const MAP_SURFACE = '#0e0e0e';
const SELECTED_RING = '#ece6f5';
const HIT_LAYER = 'tender-hit';

export interface MapStats {
  shown: number;
  /** Matches in view, or null when unknown. */
  total: number | null;
  loading: boolean;
}

interface TenderMapProps {
  /** Keep the object stable (useMemo): a new one reloads the points. */
  scope: TenderScope;
  /** Rendered at the top of the map, e.g. the run bar. */
  overlay: (stats: MapStats) => ReactNode;
}

interface HoverState {
  tender: MapTender;
  x: number;
  y: number;
}

function toFeature(t: MapTender) {
  return {
    type: 'Feature' as const,
    properties: { id: t.id },
    geometry: { type: 'Point' as const, coordinates: [t.lon, t.lat] },
  };
}

function initialView(scope: TenderScope): ViewState {
  const [only, ...rest] = scope.countries;
  return (only && rest.length === 0 && COUNTRY_VIEWS[only]) || EUROPE;
}

export function TenderMap({ scope, overlay }: TenderMapProps) {
  const mapRef = useRef<MapRef>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const requestRef = useRef<AbortController | null>(null);

  const [result, setResult] = useState<ScopedTenderResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [hover, setHover] = useState<HoverState | null>(null);
  const [selected, setSelected] = useState<MapTender | null>(null);
  const [startView] = useState(() => initialView(scope));

  // Loads the top tenders for the visible area. The backend caps each request
  // at 150, so zooming in shows more points in that place.
  const refresh = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    const b = map.getBounds();
    const bounds = {
      west: Math.max(-180, b.getWest()),
      south: Math.max(-90, b.getSouth()),
      east: Math.min(180, b.getEast()),
      north: Math.min(90, b.getNorth()),
    };

    requestRef.current?.abort();
    const controller = new AbortController();
    requestRef.current = controller;
    setLoading(true);
    fetchScopedTenders(bounds, scope, controller.signal)
      .then(setResult)
      .catch((err: Error) => {
        if (err.name === 'AbortError') return;
        toast.error(`Could not load tenders: ${err.message}`, {
          id: 'map-tenders',
        });
      })
      .finally(() => {
        if (requestRef.current === controller) setLoading(false);
      });
  }, [scope]);

  // Reload when the scope changes (the first load runs from onLoad).
  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelected(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const byId = useMemo(
    () => new Map((result?.items ?? []).map((t) => [t.id, t])),
    [result],
  );

  // Highest priority last, so it is drawn on top.
  const points = useMemo(
    () => ({
      type: 'FeatureCollection' as const,
      features: [...(result?.items ?? [])].reverse().map(toFeature),
    }),
    [result],
  );

  const selectedPoint = useMemo(
    () => ({
      type: 'FeatureCollection' as const,
      features: selected ? [toFeature(selected)] : [],
    }),
    [selected],
  );

  const tenderAt = (e: MapLayerMouseEvent) => {
    const id = e.features?.[0]?.properties?.id as string | undefined;
    return id ? byId.get(id) : undefined;
  };

  const onMouseMove = (e: MapLayerMouseEvent) => {
    const tender = tenderAt(e);
    setHover(tender ? { tender, x: e.point.x, y: e.point.y } : null);
  };

  const onClick = (e: MapLayerMouseEvent) => {
    setSelected(tenderAt(e) ?? null);
  };

  const stats: MapStats = {
    shown: result?.items.length ?? 0,
    total: result?.total ?? null,
    loading,
  };

  return (
    <div
      ref={containerRef}
      className="relative h-screen w-full overflow-hidden"
    >
      <MapGL
        ref={mapRef}
        initialViewState={startView}
        minZoom={3}
        maxZoom={13}
        mapStyle={MAP_STYLE}
        dragRotate={false}
        pitchWithRotate={false}
        attributionControl={false}
        interactiveLayerIds={[HIT_LAYER]}
        cursor={hover ? 'pointer' : undefined}
        onLoad={refresh}
        onMoveStart={() => setHover(null)}
        onMoveEnd={refresh}
        onMouseMove={onMouseMove}
        onMouseLeave={() => setHover(null)}
        onClick={onClick}
      >
        <Source id="tenders" type="geojson" data={points}>
          {/* Invisible, larger circles: the hover/click target is bigger than the dot. */}
          <Layer
            id={HIT_LAYER}
            type="circle"
            paint={{ 'circle-radius': 12, 'circle-opacity': 0 }}
          />
          <Layer
            id="tender-points"
            type="circle"
            paint={{
              'circle-radius': [
                'case',
                ['==', ['get', 'id'], hover?.tender.id ?? ''],
                7,
                5,
              ],
              'circle-color': POINT_COLOR,
              'circle-stroke-color': MAP_SURFACE,
              'circle-stroke-width': 2,
            }}
          />
        </Source>
        <Source id="selected-tender" type="geojson" data={selectedPoint}>
          <Layer
            id="selected-tender-point"
            type="circle"
            paint={{
              'circle-radius': 8,
              'circle-color': POINT_COLOR,
              'circle-stroke-color': SELECTED_RING,
              'circle-stroke-width': 2.5,
            }}
          />
        </Source>
        <NavigationControl position="bottom-left" showCompass={false} />
        <AttributionControl position="bottom-left" compact />
      </MapGL>

      <div
        className="pointer-events-none absolute top-0 left-0 z-10 flex flex-col gap-2 p-3"
        style={{ right: selected ? '28rem' : 0 }}
      >
        {overlay(stats)}
        {!loading && result && result.items.length === 0 && (
          <p className="self-start rounded-md border border-border bg-card/90 px-3 py-2 text-sm text-muted-foreground">
            No tenders in this run's scope in this area. Zoom out or move the
            map.
          </p>
        )}
      </div>

      {hover && (
        <TenderTooltip
          tender={hover.tender}
          x={hover.x}
          y={hover.y}
          containerWidth={containerRef.current?.clientWidth ?? 0}
        />
      )}

      {selected && (
        <TenderSidebar tender={selected} onClose={() => setSelected(null)} />
      )}
    </div>
  );
}
