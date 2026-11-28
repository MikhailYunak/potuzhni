import type { Evidence } from '@org/contracts';
import { ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ReviewBadge } from './labels';

interface EvidenceRowProps {
  evidence: Evidence;
  onSelect: (id: string) => void;
}

/** One evidence item in a list: source, review verdict, excerpt and date x. */
export function EvidenceRow({ evidence, onSelect }: EvidenceRowProps) {
  return (
    <button
      type="button"
      onClick={() => onSelect(evidence.id)}
      className="group flex w-full flex-col gap-1.5 rounded-md border border-border bg-muted/30 p-3 text-left transition-colors hover:border-accent/50 hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span className="flex items-center justify-between gap-2">
        <span className="truncate font-mono text-xs text-muted-foreground">
          {evidence.id} · {evidence.sourceTitle}
        </span>
        <ReviewBadge verdict={evidence.review.verdict} />
      </span>
      <span
        className={cn(
          'line-clamp-2 text-sm text-foreground',
          evidence.kind === 'field' && 'font-mono text-xs',
        )}
      >
        {evidence.kind === 'quote' ? `“${evidence.text}”` : evidence.text}
      </span>
      <span className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>
          x ={' '}
          {evidence.publishedAt ?? (
            <span className="text-amber-300">no publication date</span>
          )}
        </span>
        <ChevronRight className="size-4 opacity-50 transition-opacity group-hover:opacity-100" />
      </span>
    </button>
  );
}
