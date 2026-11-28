import type { Evidence, ReviewVerdict, Verdict } from '@org/contracts';
import type { ReactNode } from 'react';
import { Badge } from '@/components/ui/badge';
import { VERDICT_LABELS } from '@/lib/runs/steps';
import { cn } from '@/lib/utils';

const VERDICT_TONE: Record<Verdict, string> = {
  hit: 'bg-emerald-400/15 text-emerald-300',
  timing_miss: 'bg-amber-400/15 text-amber-300',
  already_open: 'bg-orange-400/15 text-orange-300',
  no_match: 'bg-destructive/15 text-destructive',
  unresolved: 'bg-muted text-muted-foreground',
};

export function VerdictBadge({ verdict }: { verdict: Verdict }) {
  return (
    <Badge className={VERDICT_TONE[verdict]}>{VERDICT_LABELS[verdict]}</Badge>
  );
}

const REVIEW_LABELS: Record<ReviewVerdict, string> = {
  supported: 'Supported',
  contradicted: 'Contradicted',
  needs_review: 'Needs review',
};

const REVIEW_TONE: Record<ReviewVerdict, string> = {
  supported: 'border-emerald-400/40 text-emerald-300',
  contradicted: 'border-destructive/50 text-destructive',
  needs_review: 'border-amber-400/40 text-amber-300',
};

export function ReviewBadge({ verdict }: { verdict: ReviewVerdict }) {
  return (
    <Badge variant="outline" className={cn('shrink-0', REVIEW_TONE[verdict])}>
      {REVIEW_LABELS[verdict]}
    </Badge>
  );
}

/** The earliest publication date among these evidence items (x of a forecast). */
export function earliestPublished(items: Evidence[]): string | null {
  const dates = items
    .map((e) => e.publishedAt)
    .filter((d): d is string => Boolean(d))
    .sort();
  return dates[0] ?? null;
}

/** A small uppercase label above a value. */
export function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <span className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
      {children}
    </span>
  );
}
