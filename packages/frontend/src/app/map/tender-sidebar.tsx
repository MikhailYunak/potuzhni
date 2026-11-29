import { ArrowRight, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { ResultPoint } from '@/lib/runs/result-points';
import { VERDICT_LABELS } from '@/lib/runs/steps';
import { ForecastBlock, SignalQuote } from '../run/run-results';
import { cpvLabel, PRECISION_LABELS } from './format';

interface TenderSidebarProps {
  point: ResultPoint;
  /** Buttons in the header, e.g. Add to favorites. */
  actions?: ReactNode;
  /** A block above the forecast, e.g. the deep analysis. */
  extra?: ReactNode;
  /** C of the run. */
  asOf?: string | null;
  onClose: () => void;
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
        {title}
      </h3>
      {children}
    </section>
  );
}

function Fact({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm text-foreground">{value ?? '—'}</dd>
    </div>
  );
}

/** The whole chain of one forecast: hypothesis → signal X → Y′ → real Y. */
export function TenderSidebar({
  point,
  asOf,
  actions,
  extra,
  onClose,
}: TenderSidebarProps) {
  const { forecast, signal, hypothesis, validation, place } = point;

  return (
    <aside
      className="pointer-events-auto absolute inset-y-0 right-0 z-30 flex w-full max-w-md flex-col border-l border-border bg-card/95 shadow-2xl backdrop-blur"
      aria-label="Forecast details"
    >
      <header className="flex items-start gap-3 border-b border-border p-5">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap gap-2">
            <Badge>
              {validation
                ? VERDICT_LABELS[validation.verdict]
                : 'Not validated yet'}
            </Badge>
            {validation?.notice?.kind === 'prior_info' && (
              <Badge variant="outline">Prior information notice</Badge>
            )}
          </div>
          <h2 className="mt-3 text-lg font-semibold leading-snug text-foreground">
            {forecast.tender}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">{forecast.buyer}</p>
          {actions && (
            <div className="mt-3 flex flex-wrap gap-2">{actions}</div>
          )}
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={onClose}
          aria-label="Close details"
        >
          <X />
        </Button>
      </header>

      <div className="flex flex-1 flex-col gap-6 overflow-y-auto p-5">
        {extra}
        <Section title="Forecast">
          <ForecastBlock
            forecast={forecast}
            validation={validation}
            asOf={asOf}
          />
        </Section>

        <Section title="Key facts">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
            <Fact
              label="Location"
              value={`${place.label} (${PRECISION_LABELS[place.precision]})`}
            />
            <Fact label="Sector" value={cpvLabel(forecast.cpv[0])} />
            <Fact
              label="Geocoded from"
              value={<span className="font-mono text-xs">{place.query}</span>}
            />
            <Fact
              label="Event kind"
              value={
                forecast.kind === 'other'
                  ? // Older runs: the milestone label opens the explanation.
                    forecast.why.split(':')[0]
                  : forecast.kind.replace(/_/g, ' ')
              }
            />
          </dl>
        </Section>

        {signal && (
          <Section title="Evidence">
            <SignalQuote signal={signal} />
          </Section>
        )}

        {hypothesis && (
          <Section title={`Hypothesis ${hypothesis.id}`}>
            <p className="text-sm font-medium">{hypothesis.event}</p>
            <ol className="flex flex-col gap-1.5 border-l border-border pl-4 text-xs text-muted-foreground">
              {hypothesis.chain.map((link) => (
                <li key={link} className="flex items-start gap-1.5">
                  <ArrowRight className="mt-0.5 size-3 shrink-0 text-accent/70" />
                  {link}
                </li>
              ))}
            </ol>
          </Section>
        )}
      </div>
    </aside>
  );
}
