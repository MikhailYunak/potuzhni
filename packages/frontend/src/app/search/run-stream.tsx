import {
  ArrowRight,
  Circle,
  CircleCheck,
  CircleMinus,
  CirclePause,
  CircleX,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { ROUTE_LABELS } from '@/lib/runs/steps';
import type { RunRoute, StepStatus } from '@/lib/runs/types';
import type { RunStreamState, StepState } from '@/lib/runs/use-run-stream';
import { cn } from '@/lib/utils';

const STATUS_ICON: Record<StepStatus, ReactNode> = {
  waiting: <Circle className="size-4 text-muted-foreground/60" />,
  running: <Loader2 className="size-4 animate-spin text-accent" />,
  done: <CircleCheck className="size-4 text-emerald-400" />,
  skipped: <CircleMinus className="size-4 text-muted-foreground" />,
  failed: <CircleX className="size-4 text-destructive" />,
  paused: <CirclePause className="size-4 text-amber-400" />,
};

const STATUS_TEXT: Record<StepStatus, string> = {
  waiting: 'Waiting',
  running: 'Running',
  done: 'Done',
  skipped: 'Skipped',
  failed: 'Failed',
  paused: 'Paused',
};

const RUN_BADGE: Record<RunStreamState['status'], string> = {
  idle: 'Not started',
  connecting: 'Connecting',
  running: 'Running',
  awaiting_export: 'Awaiting export',
  finished: 'Finished',
  failed: 'Failed',
};

const timeFormat = new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
});

function StepRow({ step }: { step: StepState }) {
  return (
    <li className="flex gap-3 py-2.5">
      <span className="mt-0.5" role="img" aria-label={STATUS_TEXT[step.status]}>
        {STATUS_ICON[step.status]}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <div className="flex items-baseline justify-between gap-3">
          <span
            className={cn(
              'text-sm font-medium',
              step.status === 'waiting' && 'text-muted-foreground',
            )}
          >
            {step.label}
          </span>
          {step.ts && (
            <time
              dateTime={step.ts}
              className="shrink-0 font-mono text-[11px] text-muted-foreground"
            >
              {timeFormat.format(new Date(step.ts))}
            </time>
          )}
        </div>
        {step.message && (
          <p
            className={cn(
              'text-sm text-muted-foreground',
              step.status === 'failed' && 'text-destructive',
            )}
          >
            {step.message}
          </p>
        )}
      </div>
    </li>
  );
}

function Notice({
  tone,
  children,
}: {
  tone: 'info' | 'warning' | 'error' | 'success';
  children: ReactNode;
}) {
  const tones = {
    info: 'border-border bg-muted/60',
    warning: 'border-amber-400/40 bg-amber-400/10',
    error: 'border-destructive/40 bg-destructive/10',
    success: 'border-emerald-400/40 bg-emerald-400/10',
  };
  return (
    <div
      className={cn(
        'flex flex-col gap-2 rounded-md border px-4 py-3 text-sm',
        tones[tone],
      )}
    >
      {children}
    </div>
  );
}

interface RunStreamProps {
  route: RunRoute;
  state: RunStreamState;
  runId: string | null;
  mock: boolean;
  /** True while the page is about to open the results by itself. */
  openingResults: boolean;
  onOpenResults: () => void;
  onNewSearch: () => void;
}

export function RunStream({
  route,
  state,
  runId,
  mock,
  openingResults,
  onOpenResults,
  onNewSearch,
}: RunStreamProps) {
  const finishedSteps = state.steps.filter(
    (s) => s.status === 'done' || s.status === 'skipped',
  ).length;
  const progress =
    state.status === 'finished'
      ? 100
      : Math.round((finishedSteps / state.steps.length) * 100);
  const active = state.status !== 'idle';

  return (
    <Card className="flex flex-col">
      <CardHeader className="flex-row items-start justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <CardTitle>Run progress</CardTitle>
          <CardDescription>
            {active
              ? `Route ${route} · ${ROUTE_LABELS[route]}`
              : `The steps of route ${route}. They start when you run the search.`}
          </CardDescription>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {mock && (
            <Badge
              variant="outline"
              title="Events are simulated in the browser until the run API exists. Put #fail in the supplier name to simulate an error."
            >
              Mock run
            </Badge>
          )}
          <Badge
            className={cn(
              state.status === 'failed' && 'bg-destructive/15 text-destructive',
              state.status === 'finished' &&
                'bg-emerald-400/15 text-emerald-300',
              state.status === 'awaiting_export' &&
                'bg-amber-400/15 text-amber-300',
            )}
          >
            {RUN_BADGE[state.status]}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <Progress
            value={progress}
            aria-label="Run progress"
            className="h-1.5"
          />
          <span className="w-10 text-right font-mono text-xs text-muted-foreground">
            {progress}%
          </span>
        </div>

        <ol aria-live="polite" className="divide-y divide-border/60">
          {state.steps.map((step) => (
            <StepRow key={step.id} step={step} />
          ))}
        </ol>

        {state.status === 'awaiting_export' && (
          <Notice tone="warning">
            <p className="font-medium">Waiting for the search tool export</p>
            <p className="text-muted-foreground">
              Run the search tool for the saved hypothesis, then import its
              Obsidian export with the CLI <code>import</code> command for run{' '}
              <code className="font-mono">{runId}</code>. The run continues here
              once the import lands.
            </p>
          </Notice>
        )}

        {state.status === 'failed' && (
          <Notice tone="error">
            <p className="font-medium">The run stopped</p>
            <p className="text-muted-foreground">{state.error}</p>
            <p className="text-muted-foreground">
              Change the search and run it again.
            </p>
          </Notice>
        )}

        {state.status === 'finished' && (
          <Notice tone="success">
            <p className="font-medium">
              {openingResults
                ? 'Run finished. Opening the map…'
                : 'Run finished'}
            </p>
            {!openingResults && (
              <Button size="sm" className="self-start" onClick={onOpenResults}>
                Open the map
                <ArrowRight />
              </Button>
            )}
          </Notice>
        )}

        {runId && (
          <>
            <Separator />
            <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
              <span>
                Run ID{' '}
                <code className="font-mono text-foreground">{runId}</code>
              </span>
              {(state.status === 'finished' ||
                state.status === 'failed' ||
                state.status === 'awaiting_export') && (
                <Button size="sm" variant="ghost" onClick={onNewSearch}>
                  <RotateCcw />
                  New search
                </Button>
              )}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
