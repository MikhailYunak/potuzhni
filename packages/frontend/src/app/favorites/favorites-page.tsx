import { cpvDivisionName, describeArea, type Favorite } from '@org/contracts';
import {
  ArrowLeft,
  ExternalLink,
  Loader2,
  MapPin,
  Star,
  Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { countryName } from '@/lib/countries';
import { fetchFavorites, removeFavorite } from '@/lib/favorites-api';
import { favoritePoints } from '@/lib/runs/result-points';
import { VERDICT_LABELS } from '@/lib/runs/steps';
import { cn } from '@/lib/utils';
import { PRECISION_LABELS } from '../map/format';
import { type MapFocus, TenderMap } from '../map/tender-map';
import { DeepAnalysisPanel } from '../run/deep-analysis-panel';
import { Eyebrow, ForecastBlock, SignalQuote } from '../run/run-results';

function FavoriteCard({
  favorite,
  selected,
  onRemove,
  onLocate,
}: {
  favorite: Favorite;
  selected: boolean;
  onRemove: () => void;
  onLocate: (() => void) | null;
}) {
  const { input, hypothesis, signal, forecast, validation, place } = favorite;
  return (
    <article
      id={`fav-${favorite.id}`}
      className={cn(
        'flex scroll-mt-4 flex-col gap-3 rounded-lg border bg-card p-4 transition-colors',
        selected ? 'border-accent' : 'border-border',
      )}
    >
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            {validation && (
              <Badge variant="outline">
                {VERDICT_LABELS[validation.verdict]}
              </Badge>
            )}
            <span className="font-mono text-[11px] text-muted-foreground">
              CPV {input.cpvPrefix} · {cpvDivisionName(input.cpvPrefix) ?? ''} ·{' '}
              {describeArea(input, countryName)} · as of (C) {input.asOf}
            </span>
          </div>
          {hypothesis && (
            <p className="text-sm font-medium leading-snug">
              {hypothesis.event}
            </p>
          )}
          {place && (
            <p className="text-xs text-muted-foreground">
              {place.label} ({PRECISION_LABELS[place.precision]})
            </p>
          )}
        </div>
        <div className="flex shrink-0 gap-1">
          {onLocate && (
            <Button size="sm" variant="ghost" onClick={onLocate}>
              <MapPin />
              Show on map
            </Button>
          )}
          <Button asChild size="sm" variant="ghost">
            <Link to={`/runs/${encodeURIComponent(favorite.runId)}`}>
              <ExternalLink />
              Open run
            </Link>
          </Button>
          <Button size="sm" variant="ghost" onClick={onRemove}>
            <Trash2 />
            Remove
          </Button>
        </div>
      </header>
      {signal && <SignalQuote signal={signal} />}
      <ForecastBlock
        forecast={forecast}
        validation={validation ?? undefined}
        asOf={input.asOf}
      />
      <p className="font-mono text-[11px] text-muted-foreground">
        Saved {favorite.savedAt.slice(0, 16).replace('T', ' ')} UTC ·{' '}
        {favorite.runId}
      </p>
    </article>
  );
}

/** The forecasts saved from run maps. */
export function FavoritesPage() {
  const [favorites, setFavorites] = useState<Favorite[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [focus, setFocus] = useState<MapFocus | null>(null);
  const points = useMemo(() => favoritePoints(favorites ?? []), [favorites]);
  const byId = useMemo(
    () => new Map((favorites ?? []).map((f) => [f.id, f])),
    [favorites],
  );

  const show = (id: string | null) => {
    setSelectedId(id);
    if (id) setFocus({ ids: [id], at: Date.now() });
  };

  // A marker clicked on the map brings its card into view.
  useEffect(() => {
    if (!selectedId) return;
    document
      .getElementById(`fav-${selectedId}`)
      ?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [selectedId]);

  useEffect(() => {
    const controller = new AbortController();
    fetchFavorites(controller.signal)
      .then(setFavorites)
      .catch((err: Error) => {
        if (err.name === 'AbortError') return;
        setError(
          err instanceof TypeError
            ? 'Could not reach the API server'
            : err.message,
        );
      });
    return () => controller.abort();
  }, []);

  const remove = async (favorite: Favorite) => {
    try {
      await removeFavorite(favorite.id);
      setFavorites((list) => list?.filter((f) => f.id !== favorite.id) ?? null);
      if (selectedId === favorite.id) setSelectedId(null);
      toast.success('Removed from favorites');
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  return (
    <div className="flex flex-col lg:h-screen lg:flex-row">
      <main className="flex w-full flex-col gap-6 px-4 py-8 sm:px-6 lg:w-1/2 lg:max-w-3xl lg:overflow-y-auto">
        <header className="flex flex-col gap-3">
          <Button asChild size="sm" variant="ghost" className="self-start">
            <Link to="/">
              <ArrowLeft />
              Search
            </Link>
          </Button>
          <Eyebrow>POTUZHNI · Favorites</Eyebrow>
          <h1 className="flex items-center gap-2 text-2xl font-semibold">
            <Star className="size-5 text-accent" />
            Saved forecasts
            {favorites && (
              <span className="font-mono text-base font-normal text-muted-foreground">
                {favorites.length}
              </span>
            )}
          </h1>
          <p className="text-sm text-muted-foreground">
            Forecasts saved from a run's map, with the signal (X), the forecast
            (Y′) and the actual tender (Y) as they were when saved.
          </p>
        </header>

        {error && <p className="text-sm text-destructive">{error}</p>}
        {!favorites && !error && (
          <Loader2
            className="size-6 animate-spin text-accent"
            aria-label="Loading"
          />
        )}
        {favorites?.length === 0 && (
          <p className="rounded-md border border-dashed border-border p-6 text-sm text-muted-foreground">
            Nothing saved yet. Open a run, click a forecast on the map and press
            "Add to favorites".
          </p>
        )}
        <div className="flex flex-col gap-4">
          {favorites?.map((f) => (
            <FavoriteCard
              key={f.id}
              favorite={f}
              selected={selectedId === f.id}
              onRemove={() => remove(f)}
              onLocate={f.place ? () => show(f.id) : null}
            />
          ))}
        </div>
      </main>
      <section
        aria-label="Map of the saved forecasts"
        className="h-[60vh] min-h-0 flex-1 border-border lg:h-auto lg:border-l"
      >
        <TenderMap
          points={points}
          selectedId={selectedId}
          onSelect={show}
          focus={focus}
          asOf={(point) => byId.get(point.id)?.input.asOf ?? null}
          sidebarExtra={(point) => {
            const fav = byId.get(point.id);
            return fav ? (
              <DeepAnalysisPanel
                runId={fav.runId}
                forecastId={fav.forecast.id}
              />
            ) : null;
          }}
          sidebarActions={(point) => {
            const fav = byId.get(point.id);
            return fav ? (
              <Button size="sm" variant="secondary" onClick={() => remove(fav)}>
                <Trash2 />
                Remove from favorites
              </Button>
            ) : null;
          }}
        />
      </section>
    </div>
  );
}
