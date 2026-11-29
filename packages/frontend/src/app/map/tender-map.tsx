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
import { type ResultPoint, VERDICT_COLORS } from '@/lib/runs/result-points';
import { VERDICT_LABELS } from '@/lib/runs/steps';
import { TenderSidebar } from './tender-sidebar';
import { TenderTooltip } from './tender-tooltip';

// Free dark basemap, no API key (© OpenStreetMap contributors © CARTO).
const MAP_STYLE =
  'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json';

const EUROPE = { longitude: 15, latitude: 58, zoom: 3.6 };
const MAP_SURFACE = '#0e0e0e';
const SELECTED_RING = '#ece6f5';
const FOCUS_RING = '#a78bfa';
const HIT_LAYER = 'forecast-hit';

const verdictOf = (p: ResultPoint) => p.validation?.verdict ?? 'pending';

function toFeature(p: ResultPoint) {
  return {
    type: 'Feature' as const,
    properties: {
      id: p.id,
      color: VERDICT_COLORS[verdictOf(p)],
      precision: p.place.precision,
    },
    geometry: { type: 'Point' as const, coordinates: [p.lon, p.lat] },
  };
}

interface HoverState {
  point: ResultPoint;
  x: number;
  y: number;
}

/** Forecasts to frame on the map; a new `at` frames them again. */
export interface MapFocus {
  ids: string[];
  at: number;
}

interface TenderMapProps {
  points: ResultPoint[];
  /** The selected forecast: its sidebar is open and the map flies to it. */
  selectedId: string | null;
  onSelect: (forecastId: string | null) => void;
  /** Controls shown at the top left, before the legend (e.g. New search). */
  actions?: ReactNode;
  /** A group of forecasts to frame and ring (e.g. a clicked hypothesis). */
  focus?: MapFocus | null;
  /** C for the forecast time line in the sidebar: one run's, or per point. */
  asOf?: string | null | ((point: ResultPoint) => string | null);
  /** Buttons for the selected forecast's sidebar. */
  sidebarActions?: (point: ResultPoint) => ReactNode;
  /** A block in the selected forecast's sidebar, above the forecast. */
  sidebarExtra?: (point: ResultPoint) => ReactNode;
}

/** The run's forecasts on the map, coloured by verdict. */
export function TenderMap({
  points,
  selectedId,
  onSelect,
  actions,
  focus = null,
  asOf = null,
  sidebarActions,
  sidebarExtra,
}: TenderMapProps) {
  const mapRef = useRef<MapRef>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<HoverState | null>(null);
  const fitted = useRef(false);

  const byId = useMemo(() => new Map(points.map((p) => [p.id, p])), [points]);
  const selected = selectedId ? (byId.get(selectedId) ?? null) : null;

  // Matched tenders last, so they are drawn on top.
  const features = useMemo(() => {
    const order = (p: ResultPoint) => (p.validation?.notice ? 1 : 0);
    return {
      type: 'FeatureCollection' as const,
      features: [...points].sort((a, b) => order(a) - order(b)).map(toFeature),
    };
  }, [points]);

  const selectedFeature = useMemo(
    () => ({
      type: 'FeatureCollection' as const,
      features: selected ? [toFeature(selected)] : [],
    }),
    [selected],
  );

  // Show every point once they are known.
  const fit = useCallback(() => {
    const map = mapRef.current;
    if (!map || !points.length || fitted.current) return;
    fitted.current = true;
    const lons = points.map((p) => p.lon);
    const lats = points.map((p) => p.lat);
    map.fitBounds(
      [
        [Math.min(...lons), Math.min(...lats)],
        [Math.max(...lons), Math.max(...lats)],
      ],
      { padding: 60, maxZoom: 8, duration: 0 },
    );
  }, [points]);

  useEffect(() => {
    fit();
  }, [fit]);

  // Frame the forecasts picked in the list: fly to one, fit several.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !focus) return;
    const group = focus.ids
      .map((id) => byId.get(id))
      .filter((p): p is ResultPoint => Boolean(p));
    const [first] = group;
    if (!first) return;
    if (group.length === 1) {
      map.flyTo({
        center: [first.lon, first.lat],
        zoom: Math.max(map.getZoom(), 7),
        duration: 800,
      });
      return;
    }
    const lons = group.map((p) => p.lon);
    const lats = group.map((p) => p.lat);
    map.fitBounds(
      [
        [Math.min(...lons), Math.min(...lats)],
        [Math.max(...lons), Math.max(...lats)],
      ],
      { padding: 90, maxZoom: 8, duration: 800 },
    );
  }, [focus, byId]);

  const focusedFeatures = useMemo(
    () => ({
      type: 'FeatureCollection' as const,
      features: (focus?.ids ?? [])
        .map((id) => byId.get(id))
        .filter((p): p is ResultPoint => Boolean(p))
        .map(toFeature),
    }),
    [focus, byId],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onSelect(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onSelect]);

  const pointAt = (e: MapLayerMouseEvent) => {
    const id = e.features?.[0]?.properties?.id as string | undefined;
    return id ? byId.get(id) : undefined;
  };

  const counts = new Map<string, number>();
  for (const p of points) {
    const v = verdictOf(p);
    counts.set(v, (counts.get(v) ?? 0) + 1);
  }

  return (
    <div ref={containerRef} className="relative h-full w-full overflow-hidden">
      <MapGL
        ref={mapRef}
        initialViewState={EUROPE}
        minZoom={2.5}
        maxZoom={13}
        mapStyle={MAP_STYLE}
        dragRotate={false}
        pitchWithRotate={false}
        attributionControl={false}
        interactiveLayerIds={[HIT_LAYER]}
        cursor={hover ? 'pointer' : undefined}
        onLoad={fit}
        onMoveStart={() => setHover(null)}
        onMouseMove={(e) => {
          const point = pointAt(e);
          setHover(point ? { point, x: e.point.x, y: e.point.y } : null);
        }}
        onMouseLeave={() => setHover(null)}
        onClick={(e) => onSelect(pointAt(e)?.id ?? null)}
      >
        <Source id="forecasts" type="geojson" data={features}>
          {/* Invisible, larger circles: the hover/click target is bigger than the dot. */}
          <Layer
            id={HIT_LAYER}
            type="circle"
            paint={{ 'circle-radius': 14, 'circle-opacity': 0 }}
          />
          {/* Approximate places (region or country): a soft halo. */}
          <Layer
            id="forecast-halo"
            type="circle"
            filter={[
              'in',
              ['get', 'precision'],
              ['literal', ['region', 'country']],
            ]}
            paint={{
              'circle-radius': [
                'match',
                ['get', 'precision'],
                'country',
                26,
                18,
              ],
              'circle-color': ['get', 'color'],
              'circle-opacity': 0.18,
            }}
          />
          <Layer
            id="forecast-points"
            type="circle"
            paint={{
              'circle-radius': [
                'case',
                ['==', ['get', 'id'], hover?.point.id ?? ''],
                8,
                6,
              ],
              'circle-color': ['get', 'color'],
              'circle-stroke-color': MAP_SURFACE,
              'circle-stroke-width': 2,
            }}
          />
        </Source>
        <Source id="focused-forecasts" type="geojson" data={focusedFeatures}>
          <Layer
            id="focused-forecast-ring"
            type="circle"
            paint={{
              'circle-radius': 11,
              'circle-color': 'rgba(0,0,0,0)',
              'circle-stroke-color': FOCUS_RING,
              'circle-stroke-width': 2,
            }}
          />
        </Source>
        <Source id="selected-forecast" type="geojson" data={selectedFeature}>
          <Layer
            id="selected-forecast-point"
            type="circle"
            paint={{
              'circle-radius': 9,
              'circle-color': ['get', 'color'],
              'circle-stroke-color': SELECTED_RING,
              'circle-stroke-width': 2.5,
            }}
          />
        </Source>
        <NavigationControl position="bottom-left" showCompass={false} />
        <AttributionControl position="bottom-left" compact />
      </MapGL>

      {/* Actions and legend */}
      <div
        className="pointer-events-none absolute top-3 left-3 z-10 flex flex-wrap items-start gap-2"
        style={{
          maxWidth: selected ? 'calc(100% - 30rem)' : 'calc(100% - 1.5rem)',
        }}
      >
        {actions && <div className="pointer-events-auto">{actions}</div>}
        <div className="flex flex-wrap gap-2 rounded-md border border-border bg-card/90 px-3 py-2 text-xs">
          {points.length === 0 ? (
            <span className="text-muted-foreground">
              No forecasts on the map yet.
            </span>
          ) : (
            [...counts].map(([verdict, count]) => (
              <span key={verdict} className="flex items-center gap-1.5">
                <span
                  className="size-2.5 rounded-full"
                  style={{
                    background:
                      VERDICT_COLORS[verdict as keyof typeof VERDICT_COLORS],
                  }}
                />
                {verdict === 'pending'
                  ? 'Not validated'
                  : VERDICT_LABELS[verdict as keyof typeof VERDICT_LABELS]}{' '}
                · {count}
              </span>
            ))
          )}
        </div>
      </div>

      {hover && (
        <TenderTooltip
          point={hover.point}
          x={hover.x}
          y={hover.y}
          containerWidth={containerRef.current?.clientWidth ?? 0}
        />
      )}

      {selected && (
        <TenderSidebar
          point={selected}
          asOf={typeof asOf === 'function' ? asOf(selected) : asOf}
          actions={sidebarActions?.(selected)}
          extra={sidebarExtra?.(selected)}
          onClose={() => onSelect(null)}
        />
      )}
    </div>
  );
}
