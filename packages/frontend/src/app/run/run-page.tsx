import type { RunReport } from '@org/contracts';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { type ReactNode, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardTitle } from '@/components/ui/card';
import type { TenderScope } from '@/lib/map-api';
import { fetchRunReport } from '@/lib/runs/runs-api';
import { TenderMap } from '../map/tender-map';
import { MapBar } from './map-bar';
import { ResultsPanel } from './results-panel';

function Centered({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      {children}
    </div>
  );
}

function Message({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action: ReactNode;
}) {
  return (
    <Centered>
      <Card className="flex max-w-md flex-col gap-3 p-6">
        <CardTitle>{title}</CardTitle>
        <CardDescription>{body}</CardDescription>
        <div className="pt-1">{action}</div>
      </Card>
    </Centered>
  );
}

/** Page 2: the map of a finished run. */
export function RunPage() {
  const { id = '' } = useParams();
  const [report, setReport] = useState<RunReport | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setReport(null);
    setError(null);
    fetchRunReport(id, controller.signal)
      .then(setReport)
      .catch((err: Error) => {
        if (err.name === 'AbortError') return;
        const message =
          err instanceof TypeError
            ? 'Could not reach the API server'
            : err.message;
        setError(message);
        toast.error(`Could not load the run: ${message}`);
      });
    return () => controller.abort();
  }, [id]);

  const scope = useMemo<TenderScope | null>(
    () =>
      report && {
        countries: report.input.countries,
        cpvPrefixes: report.input.cpvPrefixes,
      },
    [report],
  );

  const back = (
    <Button asChild variant="outline">
      <Link to="/">
        <ArrowLeft />
        New search
      </Link>
    </Button>
  );

  if (error) {
    return (
      <Message title="This run is not available" body={error} action={back} />
    );
  }
  if (!report || !scope) {
    return (
      <Centered>
        <Loader2
          className="size-6 animate-spin text-accent"
          aria-label="Loading the run"
        />
      </Centered>
    );
  }
  if (report.status !== 'finished') {
    return (
      <Message
        title="This run has not finished"
        body="The map opens once the run reaches its report. Follow its progress on the search page."
        action={
          <Button asChild>
            <Link to={`/?run=${encodeURIComponent(id)}`}>Follow the run</Link>
          </Button>
        }
      />
    );
  }

  // The evidence list comes first; the map shows the run's scope next to it.
  return (
    <div className="flex h-screen flex-col lg:flex-row">
      <aside
        aria-label="Run results"
        className="max-h-[55vh] shrink-0 overflow-y-auto border-b border-border bg-card/60 lg:max-h-none lg:w-[28rem] lg:border-r lg:border-b-0"
      >
        <ResultsPanel report={report} />
      </aside>
      <div className="relative min-h-0 min-w-0 flex-1">
        <TenderMap
          scope={scope}
          overlay={(stats) => <MapBar stats={stats} />}
        />
      </div>
    </div>
  );
}
