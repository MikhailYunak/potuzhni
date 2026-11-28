import { ExternalLink, Loader2, Sparkles, X } from 'lucide-react';
import { type ReactNode, useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  fetchTenderDetail,
  type MapTender,
  type TenderDetail,
} from '@/lib/map-api';
import {
  cpvLabel,
  daysUntil,
  formatDate,
  formatMoney,
  PRECISION_LABELS,
  STAGE_LABELS,
  safeHttpUrl,
} from './format';

interface TenderSidebarProps {
  tender: MapTender;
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

export function TenderSidebar({ tender, onClose }: TenderSidebarProps) {
  const [detail, setDetail] = useState<TenderDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setDetail(null);
    setError(null);
    fetchTenderDetail(tender.id, controller.signal)
      .then(setDetail)
      .catch((err: Error) => {
        if (err.name !== 'AbortError') setError(err.message);
      });
    return () => controller.abort();
  }, [tender.id]);

  const days = daysUntil(tender.contractEnd);
  const winners = [
    ...new Set(
      (detail?.awards ?? [])
        .map((a) => a.company)
        .filter((c): c is string => Boolean(c)),
    ),
  ];

  return (
    <aside
      className="pointer-events-auto absolute inset-y-0 right-0 z-30 flex w-full max-w-md flex-col border-l border-border bg-card/95 shadow-2xl backdrop-blur"
      aria-label="Tender details"
    >
      <header className="flex items-start gap-3 border-b border-border p-5">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap gap-2">
            <Badge>{STAGE_LABELS[tender.latestType]}</Badge>
            {tender.minBids === 1 && (
              <Badge variant="outline">Single bid</Badge>
            )}
          </div>
          <h2 className="mt-3 text-lg font-semibold leading-snug text-foreground">
            {tender.title ?? 'Untitled tender'}
          </h2>
          {tender.buyerName && (
            <p className="mt-1 text-sm text-muted-foreground">
              {tender.buyerName}
            </p>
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
        <Section title="Forecast">
          <div className="flex items-start gap-3 rounded-md border border-dashed border-border bg-muted/50 p-4 text-sm text-muted-foreground">
            <Sparkles className="mt-0.5 size-4 shrink-0 text-accent" />
            <p>
              The forecast for this buyer's next tender will appear here once
              the backend logic is ready.
            </p>
          </div>
        </Section>

        <Section title="Key facts">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
            <Fact
              label="Location"
              value={`${tender.regionName} · ${tender.country ?? ''}${
                tender.precision === 'nuts3'
                  ? ''
                  : ` (${PRECISION_LABELS[tender.precision]})`
              }`}
            />
            <Fact label="Sector" value={cpvLabel(tender.cpv)} />
            <Fact
              label="Contract ends"
              value={
                tender.contractEnd
                  ? `${formatDate(tender.contractEnd)}${
                      days !== null && days >= 0 ? ` (in ${days} days)` : ''
                    }`
                  : null
              }
            />
            <Fact
              label="Value"
              value={formatMoney(tender.value, tender.currency)}
            />
            <Fact
              label="Bids received"
              value={tender.minBids !== null ? tender.minBids : null}
            />
            <Fact
              label="Last activity"
              value={formatDate(tender.lastPublished)}
            />
          </dl>
        </Section>

        {error && (
          <p className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive-foreground">
            {error}
          </p>
        )}
        {!detail && !error && (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" /> Loading history…
          </p>
        )}

        {detail && winners.length > 0 && (
          <Section title="Winners">
            <ul className="flex flex-col gap-1 text-sm text-foreground">
              {winners.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          </Section>
        )}

        {detail && (
          <Section title={`History · ${detail.notices.length} notices`}>
            <ol className="flex flex-col gap-3 border-l border-border pl-4">
              {detail.notices.map((n) => {
                const url = safeHttpUrl(n.url);
                return (
                  <li key={n.notice_ref} className="flex flex-col gap-0.5">
                    <span className="text-xs text-muted-foreground">
                      {formatDate(n.published_at)} ·{' '}
                      {STAGE_LABELS[n.notice_type] ?? n.notice_type}
                    </span>
                    <span className="line-clamp-2 text-sm text-foreground">
                      {n.title ?? n.notice_ref}
                    </span>
                    {url && (
                      <a
                        href={url}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="inline-flex items-center gap-1 text-xs text-accent hover:underline"
                      >
                        Open notice <ExternalLink className="size-3" />
                      </a>
                    )}
                  </li>
                );
              })}
            </ol>
          </Section>
        )}

        {detail && detail.documents.length > 0 && (
          <Section title={`Documents · ${detail.documents.length}`}>
            <ul className="flex flex-col gap-1 text-sm text-foreground/90">
              {detail.documents.slice(0, 8).map((d) => (
                <li key={String(d.document_id)} className="truncate">
                  {d.filename ?? `Document ${d.document_id}`}
                </li>
              ))}
              {detail.documents.length > 8 && (
                <li className="text-muted-foreground">
                  +{detail.documents.length - 8} more
                </li>
              )}
            </ul>
          </Section>
        )}
      </div>
    </aside>
  );
}
