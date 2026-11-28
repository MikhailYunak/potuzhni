import { ExternalLink, Loader2, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  getSignalRun,
  listSignalRuns,
  type SignalFinding,
  type SignalRun,
  startSignalRun,
} from '@/lib/signals-api';

const fieldClass =
  'w-full rounded-md border border-border bg-input px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';
const label = (value: string) => value.replace(/_/g, ' ');

function Finding({ finding }: { finding: SignalFinding }) {
  return (
    <article className="rounded-lg border border-border bg-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-wider text-accent">
            {label(finding.type ?? 'Signal')}
            {finding.ruleVersion ? ` · Rule v${finding.ruleVersion}` : ''}
          </p>
          <h3 className="mt-1 text-lg font-semibold">
            {finding.buyer ?? 'Buyer unknown'}
          </h3>
        </div>
        <span className="rounded-full border border-border px-3 py-1 text-xs text-muted-foreground">
          {label(finding.status)}
        </span>
      </div>
      <p className="mt-4 text-sm leading-relaxed">{finding.summary}</p>
      {finding.cpvCodes && finding.cpvCodes.length > 0 && (
        <p className="mt-2 text-xs text-muted-foreground">
          CPV: {finding.cpvCodes.join(', ')}
          {finding.source ? ` · Source: ${finding.source}` : ''}
        </p>
      )}
      <dl className="my-4 grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
        <div>
          <dt className="text-muted-foreground">Signal public on</dt>
          <dd>{finding.signalDate ?? 'Unknown'}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Tender published on</dt>
          <dd>{finding.tenderDate ?? 'Not matched'}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Lead time</dt>
          <dd>
            {finding.leadDays === null ? 'Unknown' : `${finding.leadDays} days`}
          </dd>
        </div>
      </dl>
      {finding.quote && (
        <blockquote className="border-l-2 border-accent bg-muted p-3 text-sm leading-relaxed">
          {finding.quote}
        </blockquote>
      )}
      {finding.dateQuote && (
        <p className="mt-2 text-xs text-muted-foreground">
          Date quote: “{finding.dateQuote}”
        </p>
      )}
      {finding.quoteFound !== null && (
        <p className="mt-2 text-xs text-muted-foreground">
          {finding.quoteFound
            ? 'Quote found in source text. Check the date and meaning.'
            : 'Quote is not verified in a full source page.'}
        </p>
      )}
      {finding.hypotheses.length > 0 && (
        <div className="mt-4 text-sm">
          <h4 className="font-semibold">Purchase hypotheses</h4>
          <ul className="mt-2 list-disc space-y-2 pl-5">
            {finding.hypotheses.map((h) => (
              <li key={`${h.item}:${h.reason}`}>
                {h.item}: {h.reason}
              </li>
            ))}
          </ul>
        </div>
      )}
      {finding.ruleParameters != null && (
        <details className="mt-3 text-xs text-muted-foreground">
          <summary className="cursor-pointer">Rule parameters</summary>
          <pre className="mt-2 overflow-x-auto">
            {JSON.stringify(finding.ruleParameters, null, 2)}
          </pre>
        </details>
      )}
      <div className="mt-4 flex gap-4 text-sm text-accent">
        {finding.url && (
          <a
            href={finding.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 underline"
          >
            Signal source <ExternalLink size={14} />
          </a>
        )}
        {finding.tenderUrl && (
          <a
            href={finding.tenderUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 underline"
          >
            Tender source <ExternalLink size={14} />
          </a>
        )}
      </div>
    </article>
  );
}

export function SignalsPage() {
  const [queries, setQueries] = useState(
    'Finland university new laboratory building construction 2026 2027',
  );
  const [engine, setEngine] = useState('auto');
  const [allowPaid, setAllowPaid] = useState(false);
  const [runs, setRuns] = useState<SignalRun[]>([]);
  const [selected, setSelected] = useState<SignalRun | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [opening, setOpening] = useState(false);

  useEffect(() => {
    let disposed = false;
    listSignalRuns()
      .then(async (items) => {
        if (disposed) return;
        setRuns(items);
        if (items[0]) {
          const job = await getSignalRun(items[0].id);
          if (!disposed) setSelected(job);
        }
      })
      .catch(() => {
        if (!disposed)
          setError('Cannot load runs. Check that the backend is running.');
      });
    return () => {
      disposed = true;
    };
  }, []);

  const active = runs.find((run) => run.status === 'running');
  const activeId = active?.id;
  useEffect(() => {
    if (!activeId) return;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      try {
        const job = await getSignalRun(activeId, controller.signal);
        if (controller.signal.aborted) return;
        setRuns((items) =>
          items.map((item) => (item.id === job.id ? job : item)),
        );
        setSelected((current) => (current?.id === job.id ? job : current));
        if (job.status !== 'running') return;
      } catch {
        if (controller.signal.aborted) return;
        setError('Cannot update the run. Retrying in a few seconds.');
      }
      timer = setTimeout(poll, 2000);
    };
    timer = setTimeout(poll, 1000);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [activeId]);

  const start = async (mode: SignalRun['mode']) => {
    setBusy(true);
    setError(null);
    try {
      const job = await startSignalRun(
        mode === 'search'
          ? {
              mode,
              engine,
              queries: queries
                .split('\n')
                .map((q) => q.trim())
                .filter(Boolean),
              allowPaid,
            }
          : { mode },
      );
      setRuns((items) => [job, ...items].slice(0, 20));
      setSelected(job);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not start the run.');
    } finally {
      setBusy(false);
    }
  };
  const open = async (id: string) => {
    setOpening(true);
    setError(null);
    try {
      setSelected(await getSignalRun(id));
    } catch {
      setError('Could not load this run.');
    } finally {
      setOpening(false);
    }
  };
  const disabled = busy || opening || !!active;
  const report = selected?.report;
  const queryLines = queries
    .split('\n')
    .map((q) => q.trim())
    .filter(Boolean);
  const validQueries =
    queryLines.length >= 1 &&
    queryLines.length <= 3 &&
    queryLines.every((q) => q.length <= 600 && q.split(/\s+/).length <= 75);

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-8">
      <div className="mb-7">
        <p className="text-xs uppercase tracking-widest text-accent">
          POTUZHNI · Research
        </p>
        <h1 className="mt-2 text-3xl font-semibold">Early purchase signals</h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted-foreground">
          Find public plans before a tender. Read the source, check the date and
          review each match. Search leads have no tender match or proven lead
          time yet.
        </p>
      </div>
      <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
        <aside className="space-y-5">
          <section className="rounded-lg border border-border bg-card p-5">
            <h2 className="font-semibold">Live search</h2>
            <label htmlFor="signal-queries" className="mb-2 mt-4 block text-sm">
              Queries · one per line, up to three
            </label>
            <textarea
              id="signal-queries"
              rows={5}
              className={fieldClass}
              value={queries}
              onChange={(e) => setQueries(e.target.value)}
              disabled={disabled}
            />
            <label htmlFor="signal-engine" className="mb-2 mt-3 block text-sm">
              Search provider
            </label>
            <select
              id="signal-engine"
              className={fieldClass}
              value={engine}
              onChange={(e) => setEngine(e.target.value)}
              disabled={disabled}
            >
              <option value="auto">Auto · Brave first</option>
              <option value="brave">Brave</option>
              <option value="serpapi">SerpAPI</option>
            </select>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              Each run: up to 3 searches, 6 pages, 1 screening call and 1
              analysis call. API keys are set on the server.
            </p>
            <label className="my-4 flex items-start gap-2 text-sm">
              <input
                type="checkbox"
                checked={allowPaid}
                onChange={(e) => setAllowPaid(e.target.checked)}
                disabled={disabled}
                className="mt-1"
              />
              Use API quota for this search.
            </label>
            <Button
              className="w-full"
              disabled={disabled || !allowPaid || !validQueries}
              onClick={() => void start('search')}
            >
              <Search />
              Start live search
            </Button>
          </section>
          <section className="rounded-lg border border-border bg-card p-5">
            <h2 className="font-semibold">Local reports</h2>
            <p className="my-3 text-xs leading-relaxed text-muted-foreground">
              The demo uses synthetic data and no API calls. Saved rules use
              notices already imported with the CLI.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="secondary"
                disabled={disabled}
                onClick={() => void start('demo')}
              >
                Run offline demo
              </Button>
              <Button
                variant="outline"
                disabled={disabled}
                onClick={() => void start('rules')}
              >
                Read saved rules
              </Button>
            </div>
          </section>
          <section>
            <h2 className="mb-3 text-sm font-semibold">Recent runs</h2>
            {runs.length === 0 && (
              <p className="text-sm text-muted-foreground">
                No runs yet. Try the offline demo.
              </p>
            )}
            <div className="space-y-2">
              {runs.map((run) => (
                <button
                  key={run.id}
                  type="button"
                  disabled={opening || busy}
                  onClick={() => void open(run.id)}
                  className={`w-full rounded-md border p-3 text-left text-sm ${selected?.id === run.id ? 'border-accent bg-secondary' : 'border-border bg-card'}`}
                >
                  <span className="block font-medium">
                    {run.mode === 'demo'
                      ? 'Offline demo'
                      : run.mode === 'rules'
                        ? 'Saved rules'
                        : 'Live search'}{' '}
                    · {run.status}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {new Date(run.createdAt).toLocaleString('en-GB')}
                  </span>
                </button>
              ))}
            </div>
          </section>
        </aside>
        <section
          aria-label="Signal results"
          aria-live="polite"
          className="min-w-0 space-y-4"
        >
          {error && (
            <p
              role="alert"
              className="rounded-md border border-destructive bg-destructive/10 p-4 text-sm"
            >
              {error}
            </p>
          )}
          {selected?.error && (
            <p
              role="alert"
              className="rounded-md border border-destructive bg-destructive/10 p-4 text-sm"
            >
              {selected.error}
            </p>
          )}
          {selected?.status === 'running' && (
            <div
              role="status"
              className="flex items-center gap-3 rounded-lg border border-border bg-card p-6"
            >
              <Loader2 className="animate-spin" size={20} />
              <p className="text-sm">
                Run in progress. Results are saved on the server. You can return
                to this page later.
              </p>
            </div>
          )}
          {report && (
            <>
              <div className="rounded-lg border border-border bg-card p-5">
                <h2 className="font-semibold">
                  {report.demo
                    ? 'Synthetic demo · not real proof'
                    : 'Evidence for review'}
                </h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  {report.sourceCount} signals or sources ·{' '}
                  {report.findings.length} findings
                  {report.asOf ? ` · As of ${report.asOf}` : ''}
                </p>
                <p className="mt-2 text-xs text-muted-foreground">
                  {report.kind === 'search'
                    ? 'Exact quotes are checked against cached text. A person must verify publication dates and meaning.'
                    : 'Matches use explicit rules. Same buyer and CPV alone do not prove a renewal.'}
                </p>
                {report.errors.length > 0 && (
                  <p className="mt-3 text-xs text-destructive-foreground">
                    Run warnings:{' '}
                    {report.errors.map((e) => label(e ?? '')).join('; ')}
                  </p>
                )}
              </div>
              {report.findings.length === 0 && (
                <p className="rounded-lg border border-border p-6 text-sm text-muted-foreground">
                  No findings. For saved rules, import normalized notices with
                  the CLI first. For search, check run warnings and try a more
                  specific query.
                </p>
              )}
              {report.findings.map((finding) => (
                <Finding key={finding.id} finding={finding} />
              ))}
            </>
          )}
          {!selected && !error && (
            <div className="rounded-lg border border-dashed border-border p-10 text-center text-muted-foreground">
              <Search className="mx-auto mb-4 text-accent" />
              <h2 className="text-lg text-foreground">Start with evidence</h2>
              <p className="mt-2 text-sm">
                Run the offline demo to see dated signals, readable rules and
                source links.
              </p>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
