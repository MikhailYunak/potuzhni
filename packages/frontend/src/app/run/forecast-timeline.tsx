import type { Forecast, Validation } from '@org/contracts';
import type { CSSProperties, ReactNode } from 'react';
import { VERDICT_COLORS } from '@/lib/runs/result-points';
import { VERDICT_LABELS } from '@/lib/runs/steps';
import { cn } from '@/lib/utils';
import { formatDate } from '../map/format';

const DAY_MS = 86_400_000;
const time = (day: string) => Date.parse(`${day}T00:00:00Z`);
const days = (from: string, to: string) =>
  Math.round((time(to) - time(from)) / DAY_MS);
const signed = (n: number) =>
  `${n > 0 ? '+' : n < 0 ? '−' : '±'}${Math.abs(n)}`;

interface ForecastTimelineProps {
  forecast: Forecast;
  validation: Validation | undefined;
  /** C: the as-of date of the run, when known. */
  asOf?: string | null;
}

/** A point on the track, with its letter above or below it. */
function Marker({
  at,
  label,
  title,
  below = false,
  side = 'center',
  className,
  style,
}: {
  at: number;
  label: string;
  title: string;
  below?: boolean;
  /** Where the label sits against the point, to keep close labels apart. */
  side?: 'left' | 'center' | 'right';
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <div
      className="absolute inset-y-0"
      style={{ left: `${at}%` }}
      title={title}
    >
      <span
        className={cn(
          'absolute whitespace-nowrap font-mono text-[10px] leading-none text-muted-foreground',
          side === 'center' && '-translate-x-1/2',
          side === 'left' && '-translate-x-full pr-0.5',
          side === 'right' && 'pl-0.5',
          below ? 'top-[34px]' : 'top-0',
        )}
      >
        {label}
      </span>
      <span
        className={cn(
          'absolute top-[15px] size-3 -translate-x-1/2 rounded-full ring-2 ring-card',
          className,
        )}
        style={style}
      />
    </div>
  );
}

function Legend({
  swatch,
  name,
  children,
}: {
  swatch: ReactNode;
  name: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-baseline gap-1.5">
      <span className="flex w-3 shrink-0 justify-center self-center">
        {swatch}
      </span>
      <span className="whitespace-nowrap text-muted-foreground">{name}</span>
      <span className="text-foreground">{children}</span>
    </div>
  );
}

/**
 * The forecast as a time line: the signal X, the as-of date C, the forecast
 * window with Y′, and the real tender Y in its verdict's colour.
 */
export function ForecastTimeline({
  forecast,
  validation,
  asOf,
}: ForecastTimelineProps) {
  const x = forecast.signalDate;
  const y = validation?.notice?.date ?? null;
  const known = [x, forecast.from, forecast.to, forecast.date, y, asOf].filter(
    (d): d is string => Boolean(d),
  );
  let min = Math.min(...known.map(time));
  let max = Math.max(...known.map(time));
  const pad = (max - min) * 0.05 || 15 * DAY_MS;
  min -= pad;
  max += pad;
  const pos = (day: string) => ((time(day) - min) / (max - min)) * 100;
  const verdictColor = validation
    ? VERDICT_COLORS[validation.verdict]
    : VERDICT_COLORS.pending;
  const halfWindow = Math.round(days(forecast.from, forecast.to) / 2);
  // (X) and (Y′) labels would overlap: push them apart.
  const close = Math.abs(pos(forecast.date) - pos(x)) < 6;

  return (
    <div className="@container flex flex-col gap-2">
      <div
        className="relative mx-2 h-12"
        role="img"
        aria-label={`Signal ${x}, forecast ${forecast.date} (window ${forecast.from} to ${forecast.to})${y ? `, real tender ${y}` : ''}`}
      >
        {/* The track, and what was already known at C. */}
        <div className="absolute inset-x-0 top-[19px] h-1 rounded-full bg-border" />
        {asOf && (
          <div
            className="absolute top-[19px] h-1 rounded-full bg-muted-foreground/60"
            style={{ left: `${pos(x)}%`, width: `${pos(asOf) - pos(x)}%` }}
          />
        )}
        {/* The forecast window. */}
        <div
          className="absolute top-[15px] h-3 rounded-full bg-accent/20 ring-1 ring-accent/50"
          style={{
            left: `${pos(forecast.from)}%`,
            width: `${Math.max(pos(forecast.to) - pos(forecast.from), 0.5)}%`,
          }}
          title={`Forecast window ${formatDate(forecast.from)} – ${formatDate(forecast.to)}`}
        />
        {asOf && (
          <div
            className="absolute inset-y-0"
            style={{ left: `${pos(asOf)}%` }}
            title={`As-of date (C): ${formatDate(asOf)}`}
          >
            <span className="absolute top-0 -translate-x-1/2 font-mono text-[10px] leading-none text-muted-foreground">
              (C)
            </span>
            <span className="absolute top-[12px] h-[18px] border-l border-dashed border-muted-foreground" />
          </div>
        )}
        <Marker
          at={pos(x)}
          side={close ? 'left' : 'center'}
          label="(X)"
          title={`Signal (X): ${formatDate(x)}`}
          className="bg-foreground"
        />
        <Marker
          at={pos(forecast.date)}
          side={close ? 'right' : 'center'}
          label="(Y′)"
          title={`Forecast (Y′): ${formatDate(forecast.date)}`}
          className="rotate-45 rounded-[2px] bg-accent"
        />
        {y && (
          <Marker
            at={pos(y)}
            label="(Y)"
            below
            title={`Actual tender (Y): ${formatDate(y)}`}
            style={{ background: verdictColor }}
          />
        )}
      </div>

      <div className="grid gap-x-4 gap-y-1 text-xs @md:grid-cols-2">
        <Legend
          swatch={<span className="size-2.5 rounded-full bg-foreground" />}
          name="Signal (X)"
        >
          {formatDate(x)}
        </Legend>
        {asOf && (
          <Legend
            swatch={
              <span className="h-3 border-l border-dashed border-muted-foreground" />
            }
            name="As-of date (C)"
          >
            {formatDate(asOf)}
          </Legend>
        )}
        <Legend
          swatch={
            <span className="size-2.5 rotate-45 rounded-[2px] bg-accent" />
          }
          name="Forecast (Y′)"
        >
          {formatDate(forecast.date)}{' '}
          <span className="text-muted-foreground">± {halfWindow} d</span>
        </Legend>
        <Legend
          swatch={
            <span
              className="size-2.5 rounded-full"
              style={{ background: verdictColor }}
            />
          }
          name="Actual tender (Y)"
        >
          {y ? (
            <>
              {formatDate(y)}{' '}
              <span className="text-muted-foreground">
                {signed(days(forecast.date, y))} d vs (Y′) · {days(x, y)} d
                after (X)
              </span>
            </>
          ) : (
            <span className="text-muted-foreground">
              {validation
                ? VERDICT_LABELS[validation.verdict]
                : 'not checked yet'}
            </span>
          )}
        </Legend>
      </div>
    </div>
  );
}
