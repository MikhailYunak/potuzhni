import type { RunReport, Verdict } from '@org/contracts';
import { ArrowLeft, TriangleAlert } from 'lucide-react';
import { type ReactNode, useEffect, useRef } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { countryName } from '@/lib/countries';
import { ROUTE_LABELS, VERDICT_LABELS } from '@/lib/runs/steps';
import { EvidenceRow } from './evidence-row';
import { ForecastCard } from './forecast-card';
import { Eyebrow } from './labels';
import { SourcePanel } from './source-panel';

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <Eyebrow>{label}</Eyebrow>
      <span className="text-sm">{children}</span>
    </div>
  );
}

function SectionTitle({ title, count }: { title: string; count: number }) {
  return (
    <h2 className="flex items-baseline gap-2 text-sm font-semibold">
      {title}
      <span className="font-mono text-xs font-normal text-muted-foreground">
        {count}
      </span>
    </h2>
  );
}

function RunSummary({ report }: { report: RunReport }) {
  const { input } = report;
  const counts = new Map<Verdict, number>();
  for (const o of report.outcomes) {
    counts.set(o.verdict, (counts.get(o.verdict) ?? 0) + 1);
  }

  return (
    <header className="flex flex-col gap-4">
      <Button asChild size="sm" variant="ghost" className="self-start">
        <Link to="/">
          <ArrowLeft />
          New search
        </Link>
      </Button>
      <div className="flex flex-col gap-1">
        <span className="font-mono text-[10px] uppercase tracking-widest text-accent">
          POTUZHNI · Run results
        </span>
        <h1 className="text-lg font-semibold">
          Route {input.route} · {ROUTE_LABELS[input.route]}
        </h1>
      </div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-3">
        <Fact label="Supplier">{input.supplier || '—'}</Fact>
        <Fact label="CPV">{input.cpvPrefixes.join(', ')}</Fact>
        <Fact label="Countries">
          {input.countries.map(countryName).join(', ')}
        </Fact>
        <Fact label="Cost">
          {report.costUsd === null
            ? 'Unknown'
            : `$${report.costUsd.toFixed(2)}`}
        </Fact>
        <Fact label="Forecast date (a)">
          <span className="font-mono text-xs">{input.asOf}</span>
        </Fact>
        <Fact label="Checked through (C)">
          <span className="font-mono text-xs">{input.evaluationThrough}</span>
        </Fact>
      </div>
      {counts.size > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {[...counts].map(([verdict, count]) => (
            <Badge key={verdict} variant="outline">
              {VERDICT_LABELS[verdict]} · {count}
            </Badge>
          ))}
        </div>
      )}
    </header>
  );
}

/**
 * The left column of the results page: the run, its forecasts with their
 * evidence, the evidence no forecast uses, and the hypotheses. Selecting an
 * evidence item opens its source panel (kept in the URL as `?evidence=`).
 */
export function ResultsPanel({ report }: { report: RunReport }) {
  const [params, setParams] = useSearchParams();
  const selectedId = params.get('evidence');
  const topRef = useRef<HTMLDivElement>(null);

  const byId = new Map(report.evidence.map((e) => [e.id, e]));
  const usedIds = new Set(report.forecasts.flatMap((f) => f.evidenceIds));
  const unused = report.evidence.filter((e) => !usedIds.has(e.id));
  const outcomeOf = (forecastId: string) =>
    report.outcomes.find((o) => o.forecastId === forecastId);

  const select = (id: string) => setParams({ evidence: id });
  const back = () => setParams({});

  // Start the source panel, and the list on the way back, at the top.
  const scrolledFor = useRef(selectedId);
  useEffect(() => {
    if (scrolledFor.current === selectedId) return;
    scrolledFor.current = selectedId;
    topRef.current?.scrollIntoView({ block: 'start' });
  }, [selectedId]);

  const selected = selectedId ? byId.get(selectedId) : undefined;
  if (selected) {
    const forecast = report.forecasts.find((f) =>
      f.evidenceIds.includes(selected.id),
    );
    return (
      <div ref={topRef} className="p-5">
        <SourcePanel
          evidence={selected}
          hypothesis={report.hypotheses.find(
            (h) => h.id === selected.hypothesisId,
          )}
          forecast={forecast}
          outcome={forecast && outcomeOf(forecast.id)}
          onBack={back}
        />
      </div>
    );
  }

  return (
    <div ref={topRef} className="flex flex-col gap-6 p-5">
      <RunSummary report={report} />

      {report.synthetic && (
        <div className="flex gap-2 rounded-md border border-amber-400/40 bg-amber-400/10 p-3 text-sm">
          <TriangleAlert className="mt-0.5 size-4 shrink-0 text-amber-300" />
          <p>
            Synthetic run: every buyer, notice and quote here is invented. Do
            not use it as proof.
          </p>
        </div>
      )}

      <Separator />

      <section className="flex flex-col gap-3">
        <SectionTitle title="Forecasts" count={report.forecasts.length} />
        {report.forecasts.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No forecast in this run. The evidence below was found, but none of
            it supported a defensible publication window.
          </p>
        ) : (
          report.forecasts.map((forecast) => (
            <ForecastCard
              key={forecast.id}
              forecast={forecast}
              outcome={outcomeOf(forecast.id)}
              evidence={forecast.evidenceIds
                .map((id) => byId.get(id))
                .filter((e) => e !== undefined)}
              onSelectEvidence={select}
            />
          ))
        )}
      </section>

      <section className="flex flex-col gap-3">
        <SectionTitle
          title="Evidence without a forecast"
          count={unused.length}
        />
        <p className="text-xs text-muted-foreground">
          Contradicted, waiting for review, or with no defensible timing. Kept
          so the failed candidates stay visible.
        </p>
        {unused.map((item) => (
          <EvidenceRow key={item.id} evidence={item} onSelect={select} />
        ))}
      </section>

      <section className="flex flex-col gap-3">
        <SectionTitle title="Hypotheses" count={report.hypotheses.length} />
        <ul className="flex flex-col divide-y divide-border/60">
          {report.hypotheses.map((h) => (
            <li key={h.id} className="flex flex-col gap-1 py-2.5">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs text-muted-foreground">
                  {h.id}
                </span>
                <span className="truncate text-xs text-muted-foreground">
                  {h.buyer}
                </span>
                {h.searchDecision !== 'not_needed' && (
                  <Badge variant="outline" className="ml-auto shrink-0">
                    {h.searchDecision === 'searched' ? 'Searched' : 'Skipped'}
                  </Badge>
                )}
              </div>
              <p className="text-sm">{h.mechanism}</p>
              {h.searchReason && (
                <p className="text-xs text-muted-foreground">
                  {h.searchReason}
                </p>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
