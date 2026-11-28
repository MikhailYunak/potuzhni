import type { MapTender } from '@/lib/map-api';
import { cpvLabel, formatDate, PRECISION_LABELS, STAGE_LABELS } from './format';

const WIDTH = 300;
const OFFSET = 14;

interface TenderTooltipProps {
  tender: MapTender;
  /** Pointer position inside the map container. */
  x: number;
  y: number;
  containerWidth: number;
}

export function TenderTooltip({
  tender,
  x,
  y,
  containerWidth,
}: TenderTooltipProps) {
  // Flip to the left of the pointer near the right edge.
  const left =
    x + OFFSET + WIDTH > containerWidth ? x - OFFSET - WIDTH : x + OFFSET;
  const contractEnd = formatDate(tender.contractEnd);
  const sector = cpvLabel(tender.cpv);

  return (
    <div
      className="pointer-events-none absolute z-20 rounded-md border border-border bg-card/95 px-3 py-2.5 text-xs shadow-xl backdrop-blur"
      style={{ left, top: y + OFFSET, width: WIDTH }}
    >
      <p className="line-clamp-2 text-sm font-medium text-foreground">
        {tender.title ?? 'Untitled tender'}
      </p>
      {tender.buyerName && (
        <p className="mt-1 truncate text-muted-foreground">
          {tender.buyerName}
        </p>
      )}
      <p className="mt-1 text-muted-foreground">
        {tender.regionName} · {tender.country}
        {tender.precision !== 'nuts3' &&
          ` (${PRECISION_LABELS[tender.precision]})`}
      </p>
      <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-foreground/90">
        <span>{STAGE_LABELS[tender.latestType]}</span>
        {contractEnd && <span>Contract ends {contractEnd}</span>}
        {tender.minBids === 1 && <span>Single bid</span>}
      </div>
      {sector && <p className="mt-1 text-muted-foreground">{sector}</p>}
    </div>
  );
}
