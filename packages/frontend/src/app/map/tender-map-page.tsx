import 'maplibre-gl/dist/maplibre-gl.css';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import MapGL, {
  AttributionControl,
  Layer,
  type MapLayerMouseEvent,
  type MapRef,
  NavigationControl,
  Source,
} from 'react-map-gl/maplibre';
import {
  fetchMapFilterOptions,
  fetchMapTenders,
  type MapFilterOptions,
  type MapFilters,
  type MapTender,
  type MapTenderResult,
} from '@/lib/map-api';
import { FilterBar } from './filter-bar';
import { TenderSidebar } from './tender-sidebar';
import { TenderTooltip } from './tender-tooltip';

// Free dark basemap, no API key (© OpenStreetMap contributors © CARTO).
const MAP_STYLE =
  'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json';
// Helsinki, nudged north so the Helsinki-Uusimaa region point (north of the
// city) is not hidden under the filter bar.
const HELSINKI = { longitude: 24.9, latitude: 60.26, zoom: 9 };

// Point colour checked for contrast on the basemap's land (#0e0e0e) and water (#2c353c).
const POINT_COLOR = '#9a77f7';
const MAP_SURFACE = '#0e0e0e';
const SELECTED_RING = '#ece6f5';
const HIT_LAYER = 'tender-hit';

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

export function TenderMapPage() {
  const mapRef = useRef<MapRef>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const requestRef = useRef<AbortController | null>(null);

  const [filters, setFilters] = useState<MapFilters>({ singleBid: false });
  const [options, setOptions] = useState<MapFilterOptions | null>(null);
  const [result, setResult] = useState<MapTenderResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hover, setHover] = useState<HoverState | null>(null);
  const [selected, setSelected] = useState<MapTender | null>(null);

  useEffect(() => {
    fetchMapFilterOptions()
      .then(setOptions)
      .catch((err: Error) => setError(err.message));
  }, []);

  // Loads the top tenders for the visible area. The backend caps them at 150,
  // so zooming in shows more points in that place.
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
    fetchMapTenders(bounds, filters, controller.signal)
      .then((res) => {
        setResult(res);
        setError(null);
      })
      .catch((err: Error) => {
        if (err.name !== 'AbortError') setError(err.message);
      })
      .finally(() => {
        if (requestRef.current === controller) setLoading(false);
      });
  }, [filters]);

  // Reload when the filters change (the first load runs from onLoad).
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

  return (
    <div
      ref={containerRef}
      className="relative h-screen w-full overflow-hidden"
    >
      <MapGL
        ref={mapRef}
        initialViewState={HELSINKI}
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
        <FilterBar
          options={options}
          filters={filters}
          onChange={setFilters}
          shown={result?.items.length ?? 0}
          total={result?.total ?? null}
          loading={loading}
        />
        {error && (
          <p className="pointer-events-auto self-start rounded-md border border-destructive/40 bg-destructive/15 px-3 py-2 text-sm text-destructive-foreground">
            {error}
          </p>
        )}
        {!error && result?.total === 0 && (
          <p className="self-start rounded-md border border-border bg-card/90 px-3 py-2 text-sm text-muted-foreground">
            No tenders match these filters in this area. Zoom out or change the
            filters.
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
