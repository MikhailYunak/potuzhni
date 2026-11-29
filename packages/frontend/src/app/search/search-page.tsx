import { type RunInput, RunInputSchema } from '@org/contracts';
import { Star } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { countryName, FALLBACK_COUNTRIES } from '@/lib/countries';
import { useRun } from '@/lib/runs/use-run';
import { RunResults } from '../run/run-results';
import type { Option } from './multi-select';
import { RunForm } from './run-form';
import { RunStream } from './run-stream';

// First live case: construction works in Finland. C leaves the dataset's
// months after it (it ends late 2026) to find the real tenders in.
const DEFAULT_INPUT: RunInput = {
  cpvPrefix: '45',
  domain: '',
  countries: ['FI'],
  regions: [],
  city: '',
  sources: 'all',
  asOf: '2026-05-01',
};

const COUNTRY_OPTIONS: Option[] = FALLBACK_COUNTRIES.map((code) => ({
  value: code,
  label: `${countryName(code)} (${code})`,
  group: 'Countries',
}));

/** Page 1: the search form and the live stream of the run it starts. */
export function SearchPage() {
  const navigate = useNavigate();
  const location = useLocation();
  // "New search" on a report brings that run's input along.
  const [input, setInput] = useState<RunInput>(() => {
    const passed = RunInputSchema.safeParse(
      (location.state as { input?: unknown } | null)?.input,
    );
    return passed.success ? passed.data : DEFAULT_INPUT;
  });
  const { state, start, reset } = useRun();
  const toastedFailure = useRef<string | null>(null);
  const busy = state.status === 'connecting' || state.status === 'running';

  useEffect(() => {
    if (state.status !== 'failed' || !state.error) return;
    const key = `${state.run?.runId ?? 'none'}:${state.error}`;
    if (toastedFailure.current === key) return;
    toastedFailure.current = key;
    toast.error(
      state.error === 'Failed to fetch'
        ? 'Could not reach the API server'
        : state.error,
    );
  }, [state.status, state.error, state.run?.runId]);

  const runId = state.run?.runId;
  const researchStep = state.steps.find((s) => s.id === 'research');
  // Cards wait for research only until the Researcher step ends.
  const researching =
    busy &&
    researchStep?.status !== 'done' &&
    researchStep?.status !== 'skipped';

  return (
    <div className="relative min-h-screen">
      <div
        aria-hidden
        className="retro-grid pointer-events-none absolute inset-x-0 top-0 h-80"
      />
      <main className="relative mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-10 sm:px-6 lg:py-14">
        <header className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-3">
            <span className="font-mono text-xs uppercase tracking-widest text-accent">
              POTUZHNI
            </span>
            <Button asChild size="sm" variant="outline">
              <Link to="/favorites">
                <Star />
                Favorites
              </Link>
            </Button>
          </div>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            See the tender before it drops
          </h1>
          <p className="max-w-2xl text-muted-foreground">
            Generate hypotheses, find dated public signals (X) before the as-of
            date (C), freeze a forecast (Y′), then check it against the actual
            tender (Y) that was published.
          </p>
        </header>

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
          <RunForm
            value={input}
            onChange={setInput}
            onSubmit={() =>
              start({ ...input, domain: input.domain.trim() }).catch(
                (err: Error) => toast.error(err.message),
              )
            }
            onStop={reset}
            busy={busy}
            countryOptions={COUNTRY_OPTIONS}
          />
          <div className="flex min-w-0 flex-col gap-6">
            <RunStream
              state={state}
              onOpenReport={() => runId && navigate(`/runs/${runId}`)}
              onNewSearch={reset}
            />
            <RunResults
              hypotheses={state.hypotheses}
              research={state.research}
              forecasts={state.forecasts}
              validations={state.validations}
              places={state.places}
              researching={researching}
              asOf={input.asOf}
            />
          </div>
        </div>
      </main>
    </div>
  );
}
