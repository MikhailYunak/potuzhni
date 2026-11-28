import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { toast } from 'sonner';
import { countryName, FALLBACK_COUNTRIES } from '@/lib/countries';
import { type CountBy, fetchMapFilterOptions } from '@/lib/map-api';
import { createRun, fetchRunReport, MOCK_RUNS } from '@/lib/runs/runs-api';
import type { RunInput, RunRoute } from '@/lib/runs/types';
import { useRunStream } from '@/lib/runs/use-run-stream';
import type { Option } from './multi-select';
import { catalogItems, RunForm } from './run-form';
import { RunStream } from './run-stream';

// First live case from the brief: Finland and one CPV group.
const DEFAULT_INPUT: RunInput = {
  route: 'A',
  supplier: '',
  catalog: [],
  cpvPrefixes: ['331'],
  countries: ['FI'],
  asOf: '2026-07-01',
  evaluationThrough: new Date().toISOString().slice(0, 10),
};

const BUSY: ReadonlySet<string> = new Set([
  'connecting',
  'running',
  'awaiting_export',
]);

function countryOptions(countries: CountBy[] | null): Option[] {
  if (!countries) {
    return FALLBACK_COUNTRIES.map((code) => ({
      value: code,
      label: `${countryName(code)} (${code})`,
      group: 'Countries',
    }));
  }
  return countries.map(({ key, count }) => ({
    value: key,
    label: `${countryName(key)} (${key})`,
    hint: count.toLocaleString('en'),
    group: 'Countries in the dataset',
  }));
}

interface ActiveRun {
  id: string;
  route: RunRoute;
}

/** Page 1: the search form and the live stream of the run it starts. */
export function SearchPage() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const runParam = params.get('run');

  const [input, setInput] = useState<RunInput>(DEFAULT_INPUT);
  const [activeRun, setActiveRun] = useState<ActiveRun | null>(null);
  const [starting, setStarting] = useState(false);
  const [countries, setCountries] = useState<Option[]>(() =>
    countryOptions(null),
  );
  // The run this page started, so only that one opens its map by itself.
  const startedHere = useRef<string | null>(null);
  const activeId = useRef<string | null>(null);
  const toastedFailure = useRef<string | null>(null);

  useEffect(() => {
    fetchMapFilterOptions()
      .then((options) => setCountries(countryOptions(options.countries)))
      .catch(() => {
        // Keep the fallback list; the form still works without the dataset.
      });
  }, []);

  // `?run=<id>` keeps a reload or a Back press on the run it shows.
  useEffect(() => {
    if (!runParam) {
      activeId.current = null;
      setActiveRun(null);
      return;
    }
    if (runParam === activeId.current) return;
    const controller = new AbortController();
    fetchRunReport(runParam, controller.signal)
      .then((report) => {
        activeId.current = runParam;
        setInput(report.input);
        setActiveRun({ id: runParam, route: report.input.route });
      })
      .catch((err: Error) => {
        if (err.name === 'AbortError') return;
        toast.error(`Could not open run ${runParam}: ${err.message}`);
        setParams({}, { replace: true });
      });
    return () => controller.abort();
  }, [runParam, setParams]);

  const runId = activeRun?.id ?? null;
  const stream = useRunStream(runId, activeRun?.route ?? input.route);
  const autoOpen =
    stream.status === 'finished' &&
    runId !== null &&
    startedHere.current === runId;

  useEffect(() => {
    if (!autoOpen || !runId) return;
    const timer = setTimeout(() => navigate(`/runs/${runId}`), 900);
    return () => clearTimeout(timer);
  }, [autoOpen, runId, navigate]);

  useEffect(() => {
    if (stream.status !== 'failed' || !runId) return;
    if (toastedFailure.current === runId) return;
    toastedFailure.current = runId;
    toast.error(stream.error ?? 'The run failed');
  }, [stream.status, stream.error, runId]);

  const start = async () => {
    const clean: RunInput = {
      ...input,
      supplier: input.supplier.trim(),
      catalog: catalogItems(input),
    };
    setStarting(true);
    try {
      const id = await createRun(clean);
      startedHere.current = id;
      activeId.current = id;
      setInput(clean);
      setActiveRun({ id, route: clean.route });
      setParams({ run: id });
    } catch (err) {
      toast.error(
        err instanceof TypeError
          ? 'Could not reach the API server'
          : (err as Error).message,
      );
    } finally {
      setStarting(false);
    }
  };

  const newSearch = () => {
    startedHere.current = null;
    setParams({});
  };

  return (
    <div className="relative min-h-screen">
      <div
        aria-hidden
        className="retro-grid pointer-events-none absolute inset-x-0 top-0 h-80"
      />
      <main className="relative mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-10 sm:px-6 lg:py-14">
        <header className="flex flex-col gap-2">
          <span className="font-mono text-xs uppercase tracking-widest text-accent">
            POTUZHNI
          </span>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            See the tender before it drops
          </h1>
          <p className="max-w-2xl text-muted-foreground">
            Find a dated public signal, freeze a forecast, then check it against
            the tender that was actually published.
          </p>
        </header>

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
          <RunForm
            value={input}
            onChange={setInput}
            onSubmit={start}
            locked={starting || BUSY.has(stream.status)}
            starting={starting}
            countryOptions={countries}
          />
          <RunStream
            route={activeRun?.route ?? input.route}
            state={stream}
            runId={runId}
            mock={MOCK_RUNS}
            openingResults={autoOpen}
            onOpenResults={() => runId && navigate(`/runs/${runId}`)}
            onNewSearch={newSearch}
          />
        </div>
      </main>
    </div>
  );
}
