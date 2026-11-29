import { Badge } from '@/components/ui/badge';
import type { ResultPoint } from '@/lib/runs/result-points';
import { VERDICT_LABELS } from '@/lib/runs/steps';
import { cpvLabel, formatDate, PRECISION_LABELS } from './format';

const WIDTH = 300;
const OFFSET = 14;

interface TenderTooltipProps {
  point: ResultPoint;
  /** Pointer position inside the map container. */
  x: number;
  y: number;
  containerWidth: number;
}

/** A forecast on hover: what will be tendered, by whom, where and when. */
export function TenderTooltip({
  point,
  x,
  y,
  containerWidth,
}: TenderTooltipProps) {
  // Flip to the left of the pointer near the right edge.
  const left =
    x + OFFSET + WIDTH > containerWidth ? x - OFFSET - WIDTH : x + OFFSET;
  const { forecast, validation, place } = point;
  const sector = cpvLabel(forecast.cpv[0]);

  return (
    <div
      className="pointer-events-none absolute z-20 rounded-md border border-border bg-card/95 px-3 py-2.5 text-xs shadow-xl backdrop-blur"
      style={{ left, top: y + OFFSET, width: WIDTH }}
    >
      <p className="line-clamp-2 text-sm font-medium text-foreground">
        {forecast.tender}
      </p>
      <p className="mt-1 truncate text-muted-foreground">{forecast.buyer}</p>
      <p className="mt-1 text-muted-foreground">
        {place.label}
        {place.precision !== 'address' &&
          place.precision !== 'city' &&
          ` (${PRECISION_LABELS[place.precision]})`}
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-foreground/90">
        {validation ? (
          <Badge variant="outline">{VERDICT_LABELS[validation.verdict]}</Badge>
        ) : (
          <span>Not validated yet</span>
        )}
        <span>Forecast (Y′) {formatDate(forecast.date)}</span>
        {validation?.notice && (
          <span>Tender (Y) {formatDate(validation.notice.date)}</span>
        )}
      </div>
      {sector && <p className="mt-1 text-muted-foreground">{sector}</p>}
    </div>
  );
}
