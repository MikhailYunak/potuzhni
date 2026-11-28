import type { Evidence, Forecast, Outcome } from '@org/contracts';
import { ExternalLink } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { safeHttpUrl } from '../map/format';
import { EvidenceRow } from './evidence-row';
import { Eyebrow, earliestPublished, VerdictBadge } from './labels';

/** "y − x = 2026-09-14 − 2026-03-03 = 195 days", so anyone can redo the sum. */
function LeadLine({
  label,
  y,
  from,
  days,
}: {
  label: string;
  y: string;
  from: string | null;
  days: number | null;
}) {
  if (days === null) return null;
  return (
    <p className="font-mono text-xs text-foreground">
      {label} = {y} − {from ?? '?'} ={' '}
      <strong className="font-semibold">{days} days</strong>
    </p>
  );
}

interface ForecastCardProps {
  forecast: Forecast;
  outcome: Outcome | undefined;
  evidence: Evidence[];
  onSelectEvidence: (id: string) => void;
}

/** A frozen forecast Y′ with its outcome and the evidence X it rests on. */
export function ForecastCard({
  forecast,
  outcome,
  evidence,
  onSelectEvidence,
}: ForecastCardProps) {
  const x = earliestPublished(evidence);
  const noticeUrl = safeHttpUrl(outcome?.url ?? null);

  return (
    <article className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4">
      <header className="flex flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-2">
          {outcome ? (
            <VerdictBadge verdict={outcome.verdict} />
          ) : (
            <Badge variant="outline">No outcome yet</Badge>
          )}
          {outcome?.timing && (
            <Badge variant="outline">
              {outcome.timing === 'late' ? 'Late: after U' : 'Early: before L'}
            </Badge>
          )}
          {forecast.heuristic && (
            <Badge
              variant="outline"
              title="The Forecast Agent proposed this window; it is not fitted from history"
            >
              Heuristic window
            </Badge>
          )}
          <span className="ml-auto font-mono text-xs text-muted-foreground">
            {forecast.id}
          </span>
        </div>
        <h3 className="font-semibold leading-snug">{forecast.buyer}</h3>
        <p className="text-sm text-muted-foreground">{forecast.scope}</p>
      </header>

      <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5">
        <div className="flex flex-col gap-0.5">
          <dt>
            <Eyebrow>Window [L, U]</Eyebrow>
          </dt>
          <dd className="font-mono text-xs">
            {forecast.from} → {forecast.to}
          </dd>
        </div>
        <div className="flex flex-col gap-0.5">
          <dt>
            <Eyebrow>Frozen at a</Eyebrow>
          </dt>
          <dd className="font-mono text-xs">{forecast.asOf}</dd>
        </div>
        <div className="col-span-2 flex flex-col gap-0.5">
          <dt>
            <Eyebrow>Method</Eyebrow>
          </dt>
          <dd className="text-sm">
            {forecast.method}
            <span className="block text-xs text-muted-foreground">
              {forecast.methodDetail}
            </span>
          </dd>
        </div>
      </dl>

      {outcome && (
        <div className="flex flex-col gap-1.5 rounded-md border border-border bg-muted/40 p-3">
          <Eyebrow>Actual tender Y</Eyebrow>
          {outcome.publishedAt ? (
            <>
              <p className="flex flex-wrap items-center gap-x-2 text-sm">
                <span className="font-mono text-xs">{outcome.noticeId}</span>
                <span className="text-muted-foreground">
                  y = {outcome.publishedAt}
                </span>
                {noticeUrl && (
                  <a
                    href={noticeUrl}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="inline-flex items-center gap-1 text-xs text-accent hover:underline"
                  >
                    Open notice <ExternalLink className="size-3" />
                  </a>
                )}
              </p>
              <LeadLine
                label="y − x"
                y={outcome.publishedAt}
                from={x}
                days={outcome.leadFromSignalDays}
              />
              <LeadLine
                label="y − a"
                y={outcome.publishedAt}
                from={forecast.asOf}
                days={outcome.leadFromForecastDays}
              />
            </>
          ) : null}
          <p className="text-xs text-muted-foreground">
            {outcome.matchReason} {outcome.coverage}
          </p>
        </div>
      )}

      <div className="flex flex-col gap-2">
        <Eyebrow>Evidence X · {evidence.length}</Eyebrow>
        {evidence.map((item) => (
          <EvidenceRow
            key={item.id}
            evidence={item}
            onSelect={onSelectEvidence}
          />
        ))}
      </div>
    </article>
  );
}
