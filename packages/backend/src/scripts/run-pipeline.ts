// pnpm nx run backend:pipeline -- --cpv 45 --country FI --as-of 2026-05-01
//   [--domain "school buildings"] [--hypotheses 20] [--researched 8]
// Runs the whole pipeline from the terminal and prints each step and record.
import '../config/env.js';
import { parseArgs } from 'node:util';
import { RunInputSchema } from '@org/contracts';
import { config } from '../config/config.js';
import { runPipeline } from '../pipeline/run.js';

const { values } = parseArgs({
  options: {
    cpv: { type: 'string' },
    domain: { type: 'string', default: '' },
    country: { type: 'string', multiple: true },
    region: { type: 'string', multiple: true },
    city: { type: 'string', default: '' },
    'official-only': { type: 'boolean', default: false },
    'as-of': { type: 'string' },
    hypotheses: { type: 'string' },
    researched: { type: 'string' },
  },
});

const input = RunInputSchema.parse({
  cpvPrefix: values.cpv,
  domain: values.domain,
  countries: (values.country ?? []).flatMap((c) => c.toUpperCase().split(',')),
  regions: (values.region ?? []).flatMap((r) => r.toUpperCase().split(',')),
  city: values.city,
  sources: values['official-only'] ? 'official' : 'all',
  asOf: values['as-of'],
});
if (values.hypotheses) config.limits.hypotheses = Number(values.hypotheses);
if (values.researched) config.limits.researched = Number(values.researched);

const report = await runPipeline(input, {
  run: (u) =>
    console.log(
      `[run] ${u.status} $${u.costUsd.toFixed(4)}${u.error ? ` ${u.error}` : ''}`,
    ),
  step: (s) => console.log(`[${s.step}] ${s.status}: ${s.message}`),
  hypothesis: (h) => console.log(`  ${h.id} (${h.prior}) ${h.event}`),
  research: (r) =>
    console.log(
      `  ${r.hypothesisId} ${r.kept ? 'KEPT' : 'drop'} ${r.confidence} · ${r.signals.map((s) => `${s.date} ${s.title}`).join(' | ') || r.reason}`,
    ),
  forecast: (f) =>
    console.log(
      `  ${f.id} ${f.buyer}: ${f.tender} → ${f.date} [${f.from}…${f.to}] c=${f.confidence}`,
    ),
  validation: (v) =>
    console.log(
      `  ${v.forecastId} ${v.verdict}${v.notice ? ` ${v.notice.date} ${v.notice.buyer}: ${v.notice.title} (${v.errorDays} d)` : ''} · ${v.reason}`,
    ),
  place: (p) =>
    console.log(
      `  ${p.forecastId} ${p.precision} "${p.query}" → ${p.label} (${p.lat.toFixed(3)}, ${p.lon.toFixed(3)})`,
    ),
});
console.log(`\nSaved ${config.paths.runsDir}/${report.runId}.json`);
process.exit(report.status === 'finished' ? 0 : 1);
