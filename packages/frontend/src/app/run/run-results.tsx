import type {
  Forecast,
  Hypothesis,
  Research,
  Signal,
  Validation,
  Verdict,
} from '@org/contracts';
import { ArrowRight, ExternalLink, Loader2, MapPin } from 'lucide-react';
import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import type { RunRecords } from '@/lib/runs/use-run';
import { VERDICT_LABELS } from '@/lib/runs/steps';
import { cn } from '@/lib/utils';
import { safeHttpUrl } from '../map/format';
import { ForecastTimeline } from './forecast-timeline';

const VERDICT_TONE: Record<Verdict, string> = {
  hit: 'bg-emerald-400/15 text-emerald-300',
  early: 'bg-amber-400/15 text-amber-300',
  late: 'bg-amber-400/15 text-amber-300',
  no_match: 'bg-muted text-muted-foreground',
  before_c: 'bg-muted text-muted-foreground',
  not_due: 'bg-sky-400/15 text-sky-300',
  no_coverage: 'bg-muted text-muted-foreground',
};

const pct = (value: number) => `${Math.round(value * 100)}%`;

/** A small uppercase label above a value. */
export function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <span className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
      {children}
    </span>
  );
}

function SourceLink({
  url,
  children,
}: {
  url: string | null;
  children: ReactNode;
}) {
  const href = safeHttpUrl(url);
  if (!href) return <>{children}</>;
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-1 underline decoration-border underline-offset-2 hover:text-accent"
    >
      {children}
      <ExternalLink className="size-3 shrink-0" />
    </a>
  );
}

function ValidationLine({
  validation,
}: {
  validation: Validation | undefined;
}) {
  if (!validation) {
    return (
      <p className="text-xs text-muted-foreground">Y: not validated yet</p>
    );
  }
  const { notice } = validation;
  return (
    <div className="flex flex-col gap-1 border-t border-border/60 pt-2">
      <div className="flex flex-wrap items-center gap-2">
        <Eyebrow>Actual tender (Y)</Eyebrow>
        <Badge className={VERDICT_TONE[validation.verdict]}>
          {VERDICT_LABELS[validation.verdict]}
        </Badge>
        {notice?.kind === 'prior_info' && (
          <Badge variant="outline">Prior information notice</Badge>
        )}
      </div>
      {notice && (
        <p className="text-sm">
          <span className="font-mono text-xs text-muted-foreground">
            {notice.date}
          </span>{' '}
          {notice.buyer}:{' '}
          <SourceLink url={notice.url}>{notice.title}</SourceLink>
        </p>
      )}
      <p className="text-xs text-muted-foreground">{validation.reason}</p>
    </div>
  );
}

/** Links the result list to the map: which forecasts have a point, which is selected. */
interface LocateState {
  located: ReadonlySet<string>;
  selectedId: string | null;
  /** Forecasts the map is showing as a group (a clicked hypothesis). */
  focusedIds: ReadonlySet<string>;
  onLocate: ((forecastId: string) => void) | null;
  onFocus: ((forecastIds: string[]) => void) | null;
  /** C of the run. */
  asOf: string | null;
}

const LocateContext = createContext<LocateState>({
  located: new Set(),
  selectedId: null,
  focusedIds: new Set(),
  onLocate: null,
  onFocus: null,
  asOf: null,
});

/** Clicks on links, buttons and form controls keep their own meaning. */
const isControl = (target: EventTarget) =>
  target instanceof Element && Boolean(target.closest('a, button, input'));

export function ForecastBlock({
  forecast,
  validation,
  asOf,
}: {
  forecast: Forecast;
  validation: Validation | undefined;
  /** C, when the block is shown outside the result list (map sidebar). */
  asOf?: string | null;
}) {
  const {
    located,
    selectedId,
    onLocate,
    asOf: contextAsOf,
  } = useContext(LocateContext);
  const selected = selectedId === forecast.id;
  const locatable = Boolean(onLocate) && located.has(forecast.id);
  const ref = useRef<HTMLDivElement>(null);

  // A marker clicked on the map brings its card into view.
  useEffect(() => {
    if (selected) {
      ref.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
  }, [selected]);

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: the "Show on map" button is the keyboard path.
    // biome-ignore lint/a11y/noStaticElementInteractions: a shortcut for pointer users.
    <div
      ref={ref}
      onClick={(e) => {
        if (!locatable || isControl(e.target)) return;
        e.stopPropagation();
        onLocate?.(forecast.id);
      }}
      className={cn(
        'flex flex-col gap-2 rounded-md border border-accent/30 bg-accent/5 p-3 transition-shadow',
        locatable && 'cursor-pointer hover:border-accent/60',
        selected && 'ring-2 ring-accent',
      )}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <Eyebrow>
          Forecast (Y′) · frozen {forecast.ts.slice(11, 16)} UTC
        </Eyebrow>
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs text-muted-foreground">
            confidence {pct(forecast.confidence)}
          </span>
          {locatable && (
            <Button
              size="sm"
              variant="ghost"
              className="h-6 px-2 text-xs"
              onClick={() => onLocate?.(forecast.id)}
            >
              <MapPin className="size-3" />
              Show on map
            </Button>
          )}
        </div>
      </div>
      <p className="text-sm">
        <strong className="font-semibold">{forecast.buyer}</strong>:{' '}
        {forecast.tender}
      </p>
      <ForecastTimeline
        forecast={forecast}
        validation={validation}
        asOf={asOf ?? contextAsOf}
      />
      <details className="group text-[11px] text-muted-foreground">
        <summary className="cursor-pointer select-none hover:text-foreground">
          How the forecast (Y′) was computed
        </summary>
        <p className="mt-1 font-mono leading-relaxed">
          {forecast.signalDate} + {forecast.baseDelayDays} d (
          {forecast.delaySource === 'stated'
            ? 'date stated in the source'
            : forecast.delaySource === 'historical'
              ? `historical median, n=${forecast.sample}`
              : 'expert median'}
          )
          {forecast.adjustments.map((a) => (
            <span key={a.factor}>
              {' '}
              {a.days >= 0 ? '+' : '−'} {Math.abs(a.days)} d ({a.factor})
            </span>
          ))}{' '}
          = {forecast.date}, window {forecast.from} … {forecast.to}
        </p>
        {(forecast.cpv.length > 0 || forecast.keywords.length > 0) && (
          <p className="mt-1 font-mono">
            {forecast.cpv.length > 0 && `CPV ${forecast.cpv.join(', ')}`}
            {forecast.keywords.length > 0 &&
              ` · Y searched by “${forecast.keywords.join('”, “')}”`}
          </p>
        )}
      </details>
      <ValidationLine validation={validation} />
    </div>
  );
}

/** A signal X: its date, organisation, linked title and quote. */
export function SignalQuote({ signal }: { signal: Signal }) {
  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap items-baseline gap-2">
        <Eyebrow>Signal (X)</Eyebrow>
        <span className="font-mono text-xs text-foreground">
          x = {signal.date}
        </span>
        <span className="text-xs text-muted-foreground">
          {signal.company} · {signal.place}
        </span>
      </div>
      <p className="text-sm font-medium">
        <SourceLink url={signal.url}>{signal.title}</SourceLink>
      </p>
      <blockquote className="border-l-2 border-border pl-3 text-sm italic text-muted-foreground">
        “{signal.quote}”
      </blockquote>
    </div>
  );
}

function SignalBlock({
  signal,
  forecast,
  validation,
}: {
  signal: Signal;
  forecast: Forecast | undefined;
  validation: Validation | undefined;
}) {
  return (
    <li className="flex flex-col gap-2">
      <SignalQuote signal={signal} />
      {forecast && (
        <ForecastBlock forecast={forecast} validation={validation} />
      )}
    </li>
  );
}

function ResearchBadge({
  research,
  researching,
}: {
  research: Research | undefined;
  researching: boolean;
}) {
  if (research?.kept) {
    return (
      <Badge className="bg-emerald-400/15 text-emerald-300">
        Kept · {pct(research.confidence)}
      </Badge>
    );
  }
  if (research) {
    return (
      <Badge variant="outline">Dropped · {pct(research.confidence)}</Badge>
    );
  }
  if (researching) {
    return (
      <Badge variant="outline" className="gap-1">
        <Loader2 className="size-3 animate-spin" />
        Waiting for research
      </Badge>
    );
  }
  return <Badge variant="outline">Not researched</Badge>;
}

function HypothesisCard({
  hypothesis,
  research,
  forecasts,
  validations,
  researching,
}: {
  hypothesis: Hypothesis;
  research: Research | undefined;
  forecasts: Map<string, Forecast>;
  validations: Map<string, Validation>;
  researching: boolean;
}) {
  const { located, focusedIds, onFocus } = useContext(LocateContext);
  // The forecasts of this hypothesis that are on the map.
  const mapped = (research?.signals ?? [])
    .map((s) => forecasts.get(s.id)?.id)
    .filter((id): id is string => Boolean(id && located.has(id)));
  const clickable = Boolean(onFocus) && mapped.length > 0;
  const focused = mapped.some((id) => focusedIds.has(id));

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: each forecast's "Show on map" button is the keyboard path.
    <article
      onClick={(e) => {
        if (!clickable || isControl(e.target)) return;
        onFocus?.(mapped);
      }}
      title={clickable ? 'Show on the map' : undefined}
      className={cn(
        'flex flex-col gap-3 rounded-lg border bg-card p-4 transition-colors',
        research?.kept ? 'border-emerald-400/30' : 'border-border',
        clickable && 'cursor-pointer hover:border-accent/50',
        focused && 'border-accent/70',
      )}
    >
      <header className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-xs text-muted-foreground">
            {hypothesis.id}
          </span>
          <ResearchBadge research={research} researching={researching} />
          <span className="font-mono text-[11px] text-muted-foreground">
            prior {pct(hypothesis.prior)} · lead {hypothesis.leadMonths.min}–
            {hypothesis.leadMonths.max} mo
          </span>
        </div>
        <h3 className="text-sm font-semibold leading-snug">
          {hypothesis.event}
        </h3>
        <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-muted-foreground">
          {hypothesis.chain.map((link, i) => (
            <li key={link} className="flex items-center gap-1.5">
              {i > 0 && (
                <ArrowRight className="size-3 shrink-0 text-accent/70" />
              )}
              {link}
            </li>
          ))}
        </ol>
      </header>
      {research && (
        <p className="text-xs text-muted-foreground">
          {research.reason}{' '}
          <span className="font-mono">
            ({research.searches} searches
            {research.dropped
              ? `, ${research.dropped} signals dropped by the date check`
              : ''}
            )
          </span>
        </p>
      )}
      {research && research.signals.length > 0 && (
        <ul className="flex flex-col gap-4">
          {research.signals.map((signal) => {
            const forecast = forecasts.get(signal.id);
            return (
              <SignalBlock
                key={signal.id}
                signal={signal}
                forecast={forecast}
                validation={forecast ? validations.get(forecast.id) : undefined}
              />
            );
          })}
        </ul>
      )}
    </article>
  );
}

function Stat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 rounded-md border border-border bg-card/60 px-3 py-2">
      <Eyebrow>{label}</Eyebrow>
      <span className="font-mono text-lg">{value}</span>
    </div>
  );
}

interface RunResultsProps extends RunRecords {
  /** True while research is still going: unresearched cards say so. */
  researching?: boolean;
  /** The forecast selected on the map, highlighted and scrolled to. */
  selectedId?: string | null;
  /** Shows a forecast on the map; without it there is no map button. */
  onLocate?: (forecastId: string) => void;
  /** Forecasts the map shows as a group (a clicked hypothesis). */
  focusedIds?: readonly string[];
  /** Shows a hypothesis's forecasts on the map. */
  onFocus?: (forecastIds: string[]) => void;
  /** C of the run, drawn on each forecast's time line. */
  asOf?: string | null;
}

/** The chain hypothesis → signal X → forecast Y′ → real tender Y, per hypothesis. */
export function RunResults({
  hypotheses,
  research,
  forecasts,
  validations,
  places,
  researching = false,
  selectedId = null,
  onLocate,
  focusedIds,
  onFocus,
  asOf = null,
}: RunResultsProps) {
  const locate = useMemo<LocateState>(
    () => ({
      located: new Set(places.map((p) => p.forecastId)),
      selectedId,
      focusedIds: new Set(focusedIds ?? []),
      onLocate: onLocate ?? null,
      onFocus: onFocus ?? null,
      asOf,
    }),
    [places, selectedId, focusedIds, onLocate, onFocus, asOf],
  );
  const [filter, setFilter] = useState<'kept' | 'all'>('all');
  const researchBy = new Map(research.map((r) => [r.hypothesisId, r]));
  const forecastBy = new Map(forecasts.map((f) => [f.signalId, f]));
  const validationBy = new Map(validations.map((v) => [v.forecastId, v]));
  const hits = validations.filter((v) => v.verdict === 'hit').length;
  const matchedCount = validations.filter((v) => v.notice).length;

  // Hypotheses with a matched tender Y first, then kept, then researched,
  // then the rest; by confidence.
  const matched = new Set(
    forecasts
      .filter((f) => validationBy.get(f.id)?.notice)
      .map((f) => f.hypothesisId),
  );
  const rank = (h: Hypothesis) => {
    const r = researchBy.get(h.id);
    const base = r ? (r.kept ? 2 : 1) + r.confidence : h.prior / 10;
    return matched.has(h.id) ? base + 10 : base;
  };
  const shown = [...hypotheses]
    .filter((h) => filter === 'all' || researchBy.get(h.id)?.kept)
    .sort((a, b) => rank(b) - rank(a));

  if (!hypotheses.length) return null;

  return (
    <LocateContext.Provider value={locate}>
      <section className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          <Stat label="Hypotheses" value={hypotheses.length} />
          <Stat
            label="Kept"
            value={`${research.filter((r) => r.kept).length}/${research.length}`}
          />
          <Stat
            label="Signals (X)"
            value={research.reduce((n, r) => n + r.signals.length, 0)}
          />
          <Stat label="Forecasts (Y′)" value={forecasts.length} />
          <Stat
            label="Actual tenders (Y)"
            value={`${matchedCount} (${hits} hit)`}
          />
        </div>
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-sm font-semibold">
            Hypotheses and their evidence
          </h2>
          <ToggleGroup
            type="single"
            size="sm"
            variant="outline"
            value={filter}
            onValueChange={(v) => v && setFilter(v as 'kept' | 'all')}
          >
            <ToggleGroupItem value="all">All</ToggleGroupItem>
            <ToggleGroupItem value="kept">Kept</ToggleGroupItem>
          </ToggleGroup>
        </div>
        <div className="flex flex-col gap-3">
          {shown.map((h) => (
            <HypothesisCard
              key={h.id}
              hypothesis={h}
              research={researchBy.get(h.id)}
              forecasts={forecastBy}
              validations={validationBy}
              researching={researching}
            />
          ))}
          {!shown.length && (
            <p className="text-sm text-muted-foreground">
              No hypothesis was kept.
            </p>
          )}
        </div>
      </section>
    </LocateContext.Provider>
  );
}
