import { Loader2 } from 'lucide-react';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import type { MapStats } from '../map/tender-map';

const LAYER_SOON =
  'Appears once the run report carries locations for its forecasts and proven cases.';

/** The map's top bar on the results page: layers and how many tenders show. */
export function MapBar({ stats }: { stats: MapStats }) {
  return (
    <div className="pointer-events-auto flex flex-wrap items-center gap-3 self-start rounded-lg border border-border bg-card/90 px-3 py-2 shadow-lg backdrop-blur">
      <ToggleGroup
        type="single"
        variant="outline"
        size="sm"
        value="tenders"
        aria-label="Map layers"
      >
        <ToggleGroupItem value="tenders" className="px-3">
          Tenders in scope
        </ToggleGroupItem>
        {(['Forecast', 'Proven'] as const).map((layer) => (
          <Tooltip key={layer}>
            <TooltipTrigger asChild>
              <span>
                <ToggleGroupItem
                  value={layer.toLowerCase()}
                  disabled
                  className="px-3"
                >
                  {layer}
                </ToggleGroupItem>
              </span>
            </TooltipTrigger>
            <TooltipContent>{LAYER_SOON}</TooltipContent>
          </Tooltip>
        ))}
      </ToggleGroup>
      <span className="flex items-center gap-2 text-sm text-muted-foreground">
        {stats.loading && <Loader2 className="size-4 animate-spin" />}
        <span>
          <strong className="font-semibold text-foreground">
            {stats.shown.toLocaleString('en')}
          </strong>
          {stats.total !== null
            ? ` of ${stats.total.toLocaleString('en')}`
            : ''}{' '}
          tenders in view
        </span>
      </span>
    </div>
  );
}
