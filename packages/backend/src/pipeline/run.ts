import {
  type Forecast,
  type Hypothesis,
  type MapPlace,
  onlyCountries,
  type Research,
  type RunInput,
  type RunReport,
  type RunStep,
  type RunUpdate,
  type StepStatus,
  type StepUpdate,
  type Validation,
} from '@org/contracts';
import { config } from '../config/config.js';
import { tendersAfter } from '../dataset/tenders-after.js';
import { forecastSignal } from './forecaster.js';
import { generateHypotheses } from './generator.js';
import { locateForecast } from './locate.js';
import { researchHypothesis, SearchBudget } from './researcher.js';
import { officialSignals } from './sources.js';
import { saveReport } from './store.js';
import { errorText, mapPool, newId, now, withRetry } from './util.js';
import { validateForecast } from './validator.js';

// The pipeline (docs/plan.md): Generator → Researcher → Forecaster →
// (freeze) → Validation → report. A plain state machine: code decides what
// runs next, agents only fill in their step. Every record goes to the emitter
// as soon as it exists and the report is saved after every step.

export interface RunEmitter {
  run(update: RunUpdate): void;
  step(update: StepUpdate): void;
  hypothesis(record: Hypothesis): void;
  place(record: MapPlace): void;
  research(record: Research): void;
  forecast(record: Forecast): void;
  validation(record: Validation): void;
}

/** Geocodes every forecast of a report into `report.places`. */
export async function locatePlaces(
  report: RunReport,
  emit: Pick<RunEmitter, 'place'>,
): Promise<void> {
  const signals = new Map(
    report.research.flatMap((r) => r.signals).map((s) => [s.id, s]),
  );
  const validations = new Map(report.validations.map((v) => [v.forecastId, v]));
  report.places = [];
  // Nominatim takes one request per second, so one forecast at a time.
  for (const f of report.forecasts) {
    try {
      const place = await locateForecast(
        f,
        signals.get(f.signalId),
        validations.get(f.id),
        report.input,
      );
      if (place) {
        report.places.push(place);
        emit.place(place);
      }
    } catch {
      // Geocoding is a nicety: a failure leaves the forecast off the map.
    }
  }
}

export function newRunId(): string {
  return newId('run');
}

export async function runPipeline(
  input: RunInput,
  emit: RunEmitter,
  runId = newRunId(),
): Promise<RunReport> {
  const report: RunReport = {
    runId,
    status: 'running',
    input,
    startedAt: now(),
    finishedAt: null,
    hypotheses: [],
    research: [],
    forecasts: [],
    validations: [],
    places: [],
    costUsd: 0,
    error: null,
  };
  let current: RunStep = 'generate';

  const spend = (usd: number) => {
    report.costUsd = Math.round((report.costUsd + usd) * 1e6) / 1e6;
  };
  const runUpdate = () =>
    emit.run({
      runId,
      status: report.status,
      costUsd: report.costUsd,
      error: report.error,
    });
  const step = (name: RunStep, status: StepStatus, message: string) => {
    current = name;
    emit.step({ step: name, status, message, ts: now() });
  };

  runUpdate();
  await saveReport(report);

  try {
    if (input.sources === 'official') {
      step('generate', 'skipped', 'Official records only: no hypotheses');
      step('research', 'skipped', 'Official records only: no web search');
    } else {
      // 1 · Generator
      step(
        'generate',
        'running',
        `Writing ${config.limits.hypotheses} hypotheses…`,
      );
      const generated = await withRetry(() => generateHypotheses(input));
      spend(generated.costUsd);
      report.hypotheses = generated.hypotheses;
      for (const h of report.hypotheses) emit.hypothesis(h);
      step('generate', 'done', `${report.hypotheses.length} hypotheses`);
      await saveReport(report);
      runUpdate();

      // 2 · Researcher: the most promising hypotheses, in parallel
      const chosen = [...report.hypotheses]
        .sort((a, b) => b.prior - a.prior)
        .slice(0, config.limits.researched);
      const budget = new SearchBudget(config.limits.searchesPerRun);
      let done = 0;
      step(
        'research',
        'running',
        `Searching the web before ${input.asOf} for ${chosen.length} hypotheses…`,
      );
      await mapPool(chosen, config.limits.concurrency, async (h) => {
        let record: Research;
        try {
          const result = await withRetry(() =>
            researchHypothesis(h, input, budget, (message) =>
              step(
                'research',
                'running',
                `${done}/${chosen.length} · ${message}`,
              ),
            ),
          );
          spend(result.costUsd);
          record = result.research;
        } catch (error) {
          record = {
            hypothesisId: h.id,
            confidence: 0,
            kept: false,
            reason: `Research failed: ${errorText(error)}`,
            signals: [],
            searches: 0,
            dropped: 0,
            ts: now(),
          };
        }
        done += 1;
        report.research.push(record);
        emit.research(record);
        step(
          'research',
          'running',
          `${done}/${chosen.length} hypotheses researched`,
        );
      });
      const researched = report.research.filter((r) => r.kept);
      const searches = report.research.reduce((n, r) => n + r.searches, 0);
      step(
        'research',
        'done',
        `${researched.length} of ${chosen.length} kept · ${researched.reduce((n, r) => n + r.signals.length, 0)} signals X · ${searches} searches`,
      );
      await saveReport(report);
      runUpdate();
    }

    // 2b · Official records: code collects TED plans and expiring
    // contracts before C; a model only picks the relevant ones by id.
    step('sources', 'running', 'Collecting official records from TED…');
    try {
      const sources = await withRetry(() => officialSignals(input));
      spend(sources.costUsd);
      for (const h of sources.hypotheses) {
        report.hypotheses.push(h);
        emit.hypothesis(h);
      }
      for (const r of sources.research) {
        report.research.push(r);
        emit.research(r);
      }
      const picked = sources.research.reduce((n, r) => n + r.signals.length, 0);
      step(
        'sources',
        sources.read ? 'done' : 'skipped',
        sources.read
          ? `${sources.read} official records read · ${picked} picked as signals X`
          : 'No official records for this sphere and area before C',
      );
    } catch (error) {
      step(
        'sources',
        'skipped',
        `Official records unavailable: ${errorText(error)}`,
      );
    }
    await saveReport(report);
    runUpdate();
    const kept = report.research.filter((r) => r.kept);

    if (!kept.length) {
      step('forecast', 'skipped', 'No hypothesis reached the threshold');
      step('validate', 'skipped', 'Nothing to validate');
    } else {
      // 3 · Forecaster, then freeze Y′ before any tender after C is read
      const jobs = kept.flatMap((r) =>
        r.signals.map((signal) => ({ signal, research: r })),
      );
      step('forecast', 'running', `Forecasting ${jobs.length} tenders Y′…`);
      await mapPool(
        jobs,
        config.limits.concurrency,
        async ({ signal, research }) => {
          const hypothesis = report.hypotheses.find(
            (h) => h.id === research.hypothesisId,
          );
          if (!hypothesis) return;
          try {
            const result = await withRetry(() =>
              forecastSignal(signal, hypothesis, research, input),
            );
            spend(result.costUsd);
            report.forecasts.push(result.forecast);
            emit.forecast(result.forecast);
          } catch (error) {
            step('forecast', 'running', `${signal.id}: ${errorText(error)}`);
          }
        },
      );
      await saveReport(report);
      step(
        'forecast',
        'done',
        `${report.forecasts.length} forecasts frozen at ${now().slice(11, 19)} UTC`,
      );
      runUpdate();

      // 4 · Validation against real tenders Y published after C
      step(
        'validate',
        'running',
        `Reading tenders published after ${input.asOf}…`,
      );
      // Region runs check each project in its own country.
      const scopeCountries = onlyCountries(input) ? input.countries : [];
      const notices = await tendersAfter(input.asOf, scopeCountries);
      const signals = new Map(
        report.research.flatMap((r) => r.signals).map((s) => [s.id, s]),
      );
      step(
        'validate',
        'running',
        `Matching ${report.forecasts.length} forecasts against ${notices.length} dataset tenders and TED…`,
      );
      await mapPool(report.forecasts, config.limits.concurrency, async (f) => {
        let record: Validation;
        try {
          const result = await withRetry(() =>
            validateForecast(f, signals.get(f.signalId), notices, {
              countries: scopeCountries,
              from: input.asOf,
            }),
          );
          spend(result.costUsd);
          record = result.validation;
        } catch (error) {
          record = {
            forecastId: f.id,
            verdict: 'no_match',
            notice: null,
            errorDays: null,
            reason: `Validation failed: ${errorText(error)}`,
            ts: now(),
          };
        }
        report.validations.push(record);
        emit.validation(record);
      });
      const count = (v: string) =>
        report.validations.filter((x) => x.verdict === v).length;
      step(
        'validate',
        'done',
        `${count('hit')} hit · ${count('early')} early · ${count('late')} late · ${count('no_match')} no match · ${count('before_c')} before C · ${count('not_due')} not due · ${count('no_coverage')} no coverage`,
      );
    }

    // 5 · Locate the forecasts on the map (after validation: it does not
    // change any forecast or verdict).
    if (report.forecasts.length) {
      step(
        'locate',
        'running',
        `Locating ${report.forecasts.length} projects…`,
      );
      await locatePlaces(report, emit);
      step(
        'locate',
        'done',
        `${report.places.length} of ${report.forecasts.length} on the map`,
      );
    } else {
      step('locate', 'skipped', 'No forecasts to locate');
    }

    // 6 · Report
    report.status = 'finished';
    report.finishedAt = now();
    await saveReport(report);
    step('report', 'done', `Saved ${runId} · $${report.costUsd.toFixed(4)}`);
    runUpdate();
    return report;
  } catch (error) {
    report.status = 'failed';
    report.error = errorText(error);
    report.finishedAt = now();
    step(current, 'failed', report.error);
    await saveReport(report).catch(() => {});
    runUpdate();
    return report;
  }
}
