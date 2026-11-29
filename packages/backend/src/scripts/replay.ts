// pnpm nx run backend:replay -- <runId> [--frozen [--save]]
// Without --frozen: forecasts and validates the kept signals X of a saved run
// again, without new web searches (for tuning; prints only).
// With --frozen: validates the run's saved, frozen forecasts Y′ as they are,
// e.g. after a validation error; --save writes the new validations into the
// run's report (the forecasts and their freeze times stay untouched).
import '../config/env.js';
import { parseArgs } from 'node:util';
import { type Forecast, onlyCountries, type Validation } from '@org/contracts';
import { config } from '../config/config.js';
import { tendersAfter } from '../dataset/tenders-after.js';
import { forecastSignal } from '../pipeline/forecaster.js';
import { loadReport, saveReport } from '../pipeline/store.js';
import { errorText, mapPool, withRetry } from '../pipeline/util.js';
import { validateForecast } from '../pipeline/validator.js';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    frozen: { type: 'boolean', default: false },
    save: { type: 'boolean', default: false },
  },
});
const runId = positionals[0];
if (!runId) throw new Error('Usage: replay <runId> [--frozen [--save]]');
const report = await loadReport(runId);
if (!report) throw new Error(`No run ${runId}`);
const { input } = report;
const scopeCountries = onlyCountries(input) ? input.countries : [];
const notices = await tendersAfter(input.asOf, scopeCountries);
const signals = new Map(
  report.research.flatMap((r) => r.signals).map((s) => [s.id, s]),
);
let cost = 0;

const print = (f: Forecast, v: Validation) => {
  const y = v.notice;
  console.log(
    `${f.id} ${f.buyer} · ${f.tender}\n  x ${f.signalDate} · keywords ${f.keywords.join(', ')} · Y′ ${f.date} [${f.from}…${f.to}] frozen ${f.ts}\n  ${v.verdict}${y ? ` ${y.id} ${y.kind} ${y.date} ${y.buyer}: ${y.title} (${v.errorDays} d)` : ''} · ${v.reason}`,
  );
};

const validate = async (f: Forecast): Promise<Validation> => {
  let validation: Validation;
  try {
    const v = await withRetry(() =>
      validateForecast(f, signals.get(f.signalId), notices, {
        countries: scopeCountries,
        from: input.asOf,
      }),
    );
    cost += v.costUsd;
    validation = v.validation;
  } catch (error) {
    validation = {
      forecastId: f.id,
      verdict: 'no_match',
      notice: null,
      errorDays: null,
      reason: `Validation failed: ${errorText(error)}`,
      ts: new Date().toISOString(),
    };
  }
  print(f, validation);
  return validation;
};

if (values.frozen) {
  console.log(
    `${report.forecasts.length} frozen forecasts, ${notices.length} dataset tenders after ${input.asOf}`,
  );
  const validations = await mapPool(
    report.forecasts,
    config.limits.concurrency,
    validate,
  );
  if (values.save) {
    report.validations = validations;
    await saveReport(report);
    console.log(`Saved the validations into ${runId}`);
  }
} else {
  const jobs = report.research
    .filter((r) => r.kept)
    .flatMap((r) => r.signals.map((signal) => ({ signal, research: r })));
  console.log(
    `${jobs.length} kept signals, ${notices.length} dataset tenders after ${input.asOf}`,
  );
  await mapPool(
    jobs,
    config.limits.concurrency,
    async ({ signal, research }) => {
      const hypothesis = report.hypotheses.find(
        (h) => h.id === research.hypothesisId,
      );
      if (!hypothesis) return;
      const f = await withRetry(() =>
        forecastSignal(signal, hypothesis, research, input),
      );
      cost += f.costUsd;
      await validate(f.forecast);
    },
  );
}
console.log(`cost $${cost.toFixed(4)}`);
