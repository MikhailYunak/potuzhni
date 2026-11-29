// pnpm nx run backend:replay -- <runId>
// Forecasts and validates the signals X a saved run found again, without new
// web searches: for tuning the Forecaster and the Validator. Prints only; the
// saved run is not changed.
import '../config/env.js';
import { config } from '../config/config.js';
import { tendersAfter } from '../dataset/tenders-after.js';
import { forecastSignal } from '../pipeline/forecaster.js';
import { loadReport } from '../pipeline/store.js';
import { mapPool } from '../pipeline/util.js';
import { validateForecast } from '../pipeline/validator.js';

const runId = process.argv[2];
if (!runId) throw new Error('Usage: replay <runId>');
const report = await loadReport(runId);
if (!report) throw new Error(`No run ${runId}`);
const { input } = report;
const notices = await tendersAfter(input.asOf, input.countries);
const jobs = report.research.flatMap((r) =>
  r.signals.map((signal) => ({ signal, research: r })),
);
console.log(
  `${jobs.length} signals, ${notices.length} dataset tenders after ${input.asOf}`,
);
let cost = 0;
await mapPool(jobs, config.limits.concurrency, async ({ signal, research }) => {
  const hypothesis = report.hypotheses.find(
    (h) => h.id === research.hypothesisId,
  );
  if (!hypothesis) return;
  const f = await forecastSignal(signal, hypothesis, research, input);
  const v = await validateForecast(f.forecast, signal, notices, {
    countries: input.countries,
    from: input.asOf,
  });
  cost += f.costUsd + v.costUsd;
  const y = v.validation.notice;
  console.log(
    `${f.forecast.id} ${f.forecast.buyer} · ${f.forecast.tender}\n  keywords ${f.forecast.keywords.join(', ')} · Y′ ${f.forecast.date} [${f.forecast.from}…${f.forecast.to}]\n  ${v.validation.verdict}${y ? ` ${y.id} ${y.date} ${y.buyer}: ${y.title} (${v.validation.errorDays} d)` : ''} · ${v.validation.reason}`,
  );
});
console.log(`cost $${cost.toFixed(4)}`);
