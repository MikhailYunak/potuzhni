import { cpvDivisionName, describeArea, type Favorite } from '@org/contracts';
import { ArrowLeft, ExternalLink, Loader2, Star, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { countryName } from '@/lib/countries';
import { fetchFavorites, removeFavorite } from '@/lib/favorites-api';
import { VERDICT_LABELS } from '@/lib/runs/steps';
import { PRECISION_LABELS } from '../map/format';
import { Eyebrow, ForecastBlock, SignalQuote } from '../run/run-results';

function FavoriteCard({
  favorite,
  onRemove,
}: {
  favorite: Favorite;
  onRemove: () => void;
}) {
  const { input, hypothesis, signal, forecast, validation, place } = favorite;
  return (
    <article className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4">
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
      toast.success('Removed from favorites');
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-10 sm:px-6">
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
          <FavoriteCard key={f.id} favorite={f} onRemove={() => remove(f)} />
        ))}
      </div>
    </main>
  );
}
