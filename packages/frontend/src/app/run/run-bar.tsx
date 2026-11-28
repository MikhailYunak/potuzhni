import { ArrowLeft, Loader2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { countryName } from '@/lib/countries';
import { ROUTE_LABELS, VERDICT_LABELS } from '@/lib/runs/steps';
import type { RunReport, Verdict } from '@/lib/runs/types';
import type { MapStats } from '../map/tender-map';

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
        {label}
      </span>
      <span className="text-sm text-foreground">{children}</span>
    </div>
  );
}

const LAYER_SOON =
  'Appears once the run report carries locations for its forecasts and proven cases.';

interface RunBarProps {
  report: RunReport;
  stats: MapStats;
}

/** Page 2 header: what the run was, its outcome counts and the map layers. */
export function RunBar({ report, stats }: RunBarProps) {
  const { input } = report;
  const outcomes = Object.entries(report.outcomes).filter(
    ([, count]) => count,
  ) as [Verdict, number][];

  return (
    <div className="pointer-events-auto flex flex-col gap-3 rounded-lg border border-border bg-card/90 px-4 py-3 shadow-lg backdrop-blur">
      <div className="flex flex-wrap items-center gap-3">
        <Button asChild size="sm" variant="ghost">
          <Link to="/">
            <ArrowLeft />
            New search
          </Link>
        </Button>
        <Separator orientation="vertical" className="h-6!" />
        <div className="flex flex-col">
          <span className="font-mono text-[10px] uppercase tracking-widest text-accent">
            POTUZHNI · Run results
          </span>
          <span className="text-base font-semibold">
            Route {input.route} · {ROUTE_LABELS[input.route]}
          </span>
        </div>
        {report.synthetic && (
          <Badge variant="outline" title="Mock or fixture data: not real proof">
            Synthetic run
          </Badge>
        )}

        <ToggleGroup
          type="single"
          variant="outline"
          size="sm"
          value="tenders"
          className="ml-auto"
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
      </div>

      <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
        <Fact label="Supplier">{input.supplier || '—'}</Fact>
        <Fact label="CPV">{input.cpvPrefixes.join(', ')}</Fact>
        <Fact label="Countries">
          {input.countries.map(countryName).join(', ')}
        </Fact>
        <Fact label="Forecast date (a)">{input.asOf}</Fact>
        <Fact label="Checked through (C)">{input.evaluationThrough}</Fact>
        <Fact label="Outcomes">
          {outcomes.length === 0 ? (
            <span className="text-muted-foreground">
              No forecast in this run
            </span>
          ) : (
            <span className="flex flex-wrap gap-1.5">
              {outcomes.map(([verdict, count]) => (
                <Badge key={verdict} variant="outline">
                  {VERDICT_LABELS[verdict]} · {count}
                </Badge>
              ))}
            </span>
          )}
        </Fact>

        <div className="ml-auto flex items-center gap-2 text-sm text-muted-foreground">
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
        </div>
      </div>
    </div>
  );
}
