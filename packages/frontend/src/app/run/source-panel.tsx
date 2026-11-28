import type { Evidence, Forecast, Hypothesis, Outcome } from '@org/contracts';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { safeHttpUrl } from '../map/format';
import { Eyebrow, ReviewBadge, VerdictBadge } from './labels';

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <Eyebrow>{title}</Eyebrow>
      {children}
    </section>
  );
}

function Bullets({ items }: { items: string[] }) {
  return (
    <ul className="flex list-disc flex-col gap-1 pl-4 text-sm">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

interface SourcePanelProps {
  evidence: Evidence;
  hypothesis: Hypothesis | undefined;
  /** The forecast built on this evidence, with its outcome, if any. */
  forecast: Forecast | undefined;
  outcome: Outcome | undefined;
  onBack: () => void;
}

/** Everything about one evidence item: the exact text, its dates and review. */
export function SourcePanel({
  evidence,
  hypothesis,
  forecast,
  outcome,
  onBack,
}: SourcePanelProps) {
  const url = safeHttpUrl(evidence.url);

  return (
    <div className="flex flex-col gap-5">
      <Button variant="ghost" size="sm" className="self-start" onClick={onBack}>
        <ArrowLeft />
        All evidence
      </Button>

      <header className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-xs text-muted-foreground">
            {evidence.id} · {evidence.hypothesisId}
          </span>
          <ReviewBadge verdict={evidence.review.verdict} />
        </div>
        <h2 className="text-lg font-semibold leading-snug">
          {evidence.sourceTitle}
        </h2>
      </header>

      <Section
        title={evidence.kind === 'quote' ? 'Exact quote' : 'Public field'}
      >
        <blockquote
          className={cn(
            'border-l-2 border-accent pl-3 text-sm leading-relaxed',
            evidence.kind === 'field' && 'font-mono text-xs',
          )}
        >
          {evidence.text}
        </blockquote>
        <p className="text-xs text-muted-foreground">{evidence.locator}</p>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
          {url && (
            <a
              href={url}
              target="_blank"
              rel="noreferrer noopener"
              className="inline-flex items-center gap-1 text-accent hover:underline"
            >
              Open source <ExternalLink className="size-3" />
            </a>
          )}
          {evidence.noticeId && (
            <span className="font-mono text-muted-foreground">
              Notice {evidence.noticeId}
            </span>
          )}
          {evidence.lotId && (
            <span className="font-mono text-muted-foreground">
              {evidence.lotId}
            </span>
          )}
        </div>
      </Section>

      <Section title="Dates">
        <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
          <div className="flex flex-col gap-0.5">
            <dt className="text-xs text-muted-foreground">Published (x)</dt>
            <dd className="font-mono text-xs">
              {evidence.publishedAt ?? (
                <span className="text-amber-300">Unknown</span>
              )}
            </dd>
          </div>
          <div className="flex flex-col gap-0.5">
            <dt className="text-xs text-muted-foreground">Retrieved</dt>
            <dd className="font-mono text-xs">{evidence.retrievedAt}</dd>
          </div>
        </dl>
        <p className="text-xs text-muted-foreground">
          {evidence.publishedAt
            ? 'x is the earliest verifiable publication date of this version.'
            : 'Without a publication date this item cannot date a signal; the retrieval date never stands in for it.'}
        </p>
      </Section>

      {evidence.facts.length > 0 && (
        <Section title="Facts">
          <Bullets items={evidence.facts} />
        </Section>
      )}
      {evidence.inferences.length > 0 && (
        <Section title="Inference, not fact">
          <Bullets items={evidence.inferences} />
        </Section>
      )}

      <Section title="Evidence Reviewer">
        <p className="text-sm">{evidence.review.reason}</p>
        <p className="font-mono text-xs text-muted-foreground">
          Cites {evidence.review.citedEvidenceIds.join(', ')}
        </p>
      </Section>

      {hypothesis && (
        <Section title={`Hypothesis ${hypothesis.id}`}>
          <p className="text-sm">{hypothesis.mechanism}</p>
          <dl className="flex flex-col gap-1.5 text-sm">
            <div>
              <dt className="inline text-muted-foreground">Buyer: </dt>
              <dd className="inline">{hypothesis.buyer}</dd>
            </div>
            <div>
              <dt className="inline text-muted-foreground">
                Expected source:{' '}
              </dt>
              <dd className="inline">{hypothesis.expectedSource}</dd>
            </div>
            <div>
              <dt className="inline text-muted-foreground">
                What would disprove it:{' '}
              </dt>
              <dd className="inline">{hypothesis.disproof}</dd>
            </div>
          </dl>
        </Section>
      )}

      <Section title="Forecast">
        {forecast ? (
          <div className="flex flex-wrap items-center gap-2 text-sm">
            {outcome && <VerdictBadge verdict={outcome.verdict} />}
            <span className="font-mono text-xs">
              {forecast.id} · {forecast.from} → {forecast.to}
            </span>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            No forecast rests on this evidence.
          </p>
        )}
      </Section>
    </div>
  );
}
