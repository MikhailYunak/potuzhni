import {
  cpvDivisionName,
  describeArea,
  onlyCountries,
  type RunReport,
} from '@org/contracts';
import { ArrowLeft, Loader2, Search, Star } from 'lucide-react';
import {
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { Link, useParams } from 'react-router';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import { countryName } from '@/lib/countries';
import {
  addFavorite,
  favoriteId,
  fetchFavorites,
  removeFavorite,
} from '@/lib/favorites-api';
import { resultPoints } from '@/lib/runs/result-points';
import { fetchRunReport } from '@/lib/runs/runs-api';
import { DeepAnalysisPanel } from './deep-analysis-panel';
import { type MapFocus, TenderMap } from '../map/tender-map';
import { Eyebrow, RunResults } from './run-results';

function Centered({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      {children}
    </div>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <Eyebrow>{label}</Eyebrow>
      <span className="text-sm">{children}</span>
    </div>
  );
}

/** Page 2: the saved report of a run. It refreshes while the run goes on. */
export function RunPage() {
  const { id = '' } = useParams();
  const [report, setReport] = useState<RunReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // Ids of this run's forecasts that are saved as favorites.
  const [saved, setSaved] = useState<ReadonlySet<string>>(new Set());
  useEffect(() => {
    fetchFavorites()
      .then((list) => setSaved(new Set(list.map((f) => f.id))))
      .catch(() => {});
  }, []);
  const toggleSaved = useCallback(
    async (forecastId: string) => {
      const favId = favoriteId(id, forecastId);
      const wasSaved = saved.has(favId);
      try {
        if (wasSaved) await removeFavorite(favId);
        else await addFavorite(id, forecastId);
        setSaved((prev) => {
          const next = new Set(prev);
          if (wasSaved) next.delete(favId);
          else next.add(favId);
          return next;
        });
        toast.success(
          wasSaved ? 'Removed from favorites' : 'Added to favorites',
        );
      } catch (err) {
        toast.error((err as Error).message);
      }
    },
    [id, saved],
  );
  // What the map shows as a group; `at` makes a repeated click move it again.
  const [focus, setFocus] = useState<MapFocus | null>(null);
  // One forecast: select it (opens its sidebar). Several: frame them all.
  const showForecasts = useCallback((ids: string[]) => {
    setSelectedId(ids.length === 1 ? (ids[0] ?? null) : null);
    setFocus({ ids, at: Date.now() });
  }, []);
  const showForecast = useCallback(
    (id: string | null) => {
      if (id) showForecasts([id]);
      else setSelectedId(null);
    },
    [showForecasts],
  );
  const points = useMemo(() => (report ? resultPoints(report) : []), [report]);

  useEffect(() => {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    setReport(null);
    setError(null);
    const load = () =>
      fetchRunReport(id, controller.signal)
        .then((next) => {
          setReport(next);
          if (next.status === 'running') timer = setTimeout(load, 4000);
        })
        .catch((err: Error) => {
          if (err.name === 'AbortError') return;
          setError(
            err instanceof TypeError
              ? 'Could not reach the API server'
              : err.message,
          );
        });
    load();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [id]);

  // Back to the search, with this run's sphere, countries and C filled in.
  const back = (
    <Button asChild size="sm" variant="ghost" className="self-start">
      <Link to="/" state={report ? { input: report.input } : undefined}>
        <ArrowLeft />
        New search
      </Link>
    </Button>
  );

  if (error) {
    return (
      <Centered>
        <Card className="flex max-w-md flex-col gap-3 p-6">
          <CardTitle>This run is not available</CardTitle>
          <CardDescription>{error}</CardDescription>
          <div className="pt-1">{back}</div>
        </Card>
      </Centered>
    );
  }
  if (!report) {
    return (
      <Centered>
        <Loader2
          className="size-6 animate-spin text-accent"
          aria-label="Loading the run"
        />
      </Centered>
    );
  }

  const { input } = report;
  return (
    <div className="flex flex-col lg:h-screen lg:flex-row">
      <main className="flex w-full flex-col gap-6 px-4 py-8 sm:px-6 lg:w-1/2 lg:max-w-3xl lg:overflow-y-auto">
        <header className="flex flex-col gap-4">
          {back}
          <div className="flex flex-col gap-1">
            <span className="font-mono text-xs uppercase tracking-widest text-accent">
              POTUZHNI · Run report
            </span>
            <h1 className="flex flex-wrap items-center gap-3 text-2xl font-semibold">
              {cpvDivisionName(input.cpvPrefix) ?? `CPV ${input.cpvPrefix}`}
              {input.domain && (
                <span className="text-muted-foreground">· {input.domain}</span>
              )}
              <Badge variant="outline">{report.status}</Badge>
            </h1>
          </div>
          <div className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-4">
            <Fact label="Sphere">CPV {input.cpvPrefix}</Fact>
            <Fact label="Area">
              {onlyCountries(input) || input.regions.length
                ? describeArea(input, countryName)
                : 'Whole world'}
            </Fact>
            <Fact label="As-of date (C)">
              <span className="font-mono">{input.asOf}</span>
            </Fact>
            <Fact label="Cost">
              <span className="font-mono">${report.costUsd.toFixed(4)}</span>
            </Fact>
          </div>
          {report.error && (
            <p className="text-sm text-destructive">{report.error}</p>
          )}
          <p className="font-mono text-xs text-muted-foreground">
            {report.runId} · started{' '}
            {report.startedAt.slice(0, 16).replace('T', ' ')} UTC
          </p>
        </header>
        <RunResults
          hypotheses={report.hypotheses}
          research={report.research}
          forecasts={report.forecasts}
          validations={report.validations}
          places={report.places}
          researching={report.status === 'running'}
          selectedId={selectedId}
          onLocate={showForecast}
          focusedIds={focus?.ids}
          onFocus={showForecasts}
          asOf={input.asOf}
        />
      </main>
      <section
        aria-label="Map of the forecasts"
        className="h-[60vh] min-h-0 flex-1 border-border lg:h-auto lg:border-l"
      >
        <TenderMap
          points={points}
          selectedId={selectedId}
          onSelect={showForecast}
          focus={focus}
          asOf={input.asOf}
          sidebarExtra={(point) => (
            <DeepAnalysisPanel runId={id} forecastId={point.id} />
          )}
          sidebarActions={(point) => {
            const isSaved = saved.has(favoriteId(id, point.id));
            return (
              <Button
                size="sm"
                variant={isSaved ? 'secondary' : 'default'}
                onClick={() => toggleSaved(point.id)}
              >
                <Star className={isSaved ? 'fill-current' : undefined} />
                {isSaved ? 'Saved to favorites' : 'Add to favorites'}
              </Button>
            );
          }}
          actions={
            <Button asChild size="sm" className="shadow-lg">
              <Link to="/" state={{ input }}>
                <Search />
                New search
              </Link>
            </Button>
          }
        />
      </section>
    </div>
  );
}
