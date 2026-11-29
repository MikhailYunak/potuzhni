import { cpvDivisionName, type RunReport } from '@org/contracts';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { type ReactNode, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import { countryName } from '@/lib/countries';
import { fetchRunReport } from '@/lib/runs/runs-api';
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

  const back = (
    <Button asChild size="sm" variant="ghost" className="self-start">
      <Link to="/">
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
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-10 sm:px-6">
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
          <Fact label="Countries">
            {input.countries.map(countryName).join(', ')}
          </Fact>
          <Fact label="As-of date C">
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
        researching={report.status === 'running'}
      />
    </main>
  );
}
