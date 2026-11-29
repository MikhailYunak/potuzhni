// pnpm nx run backend:export -- <runId> [<runId> …]
// Writes a saved run as Markdown to docs/runs/<runId>.md, for the write-up:
// proven cases first (with the full chain X → Y′ → Y), then every kept
// hypothesis, then one line per dropped or unresearched one.
import '../config/env.js';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import {
  cpvDivisionName,
  describeCountries,
  type Forecast,
  type Hypothesis,
  type MapPlace,
  type Research,
  type RunReport,
  type Signal,
  type Validation,
  type Verdict,
} from '@org/contracts';
import { loadReport } from '../pipeline/store.js';
import { countryName } from '../pipeline/util.js';
import { workspaceRoot } from '../paths.js';

const VERDICT: Record<Verdict, string> = {
  hit: '✅ Hit',
  early: '🟡 Early',
  late: '🟡 Late',
  no_match: '— No match',
  before_c: '— Due before C',
  not_due: '⏳ Not due yet',
  no_coverage: '— No tender source for this country',
};

const pct = (n: number) => `${Math.round(n * 100)}%`;
const md = (text: string) => text.replace(/\|/g, '\\|').replace(/\n+/g, ' ');

function formula(f: Forecast): string {
  const adjustments = f.adjustments
    .map(
      (a) => ` ${a.days >= 0 ? '+' : '−'} ${Math.abs(a.days)} d (${a.factor})`,
    )
    .join('');
  const basis =
    f.delaySource === 'stated'
      ? 'date stated in the source'
      : f.delaySource === 'historical'
        ? `historical median, n=${f.sample}`
        : 'expert median';
  return `${f.signalDate} + ${f.baseDelayDays} d (${basis})${adjustments} = **${f.date}**`;
}

let places = new Map<string, MapPlace>();

function chainBlock(
  h: Hypothesis,
  r: Research | undefined,
  s: Signal,
  f: Forecast | undefined,
  v: Validation | undefined,
): string {
  const lines = [
    `- **Hypothesis ${h.id}:** ${h.event}`,
    `  - Chain: ${h.chain.join(' → ')}`,
    `- **Signal (X)** (x = ${s.date}): [${md(s.title)}](${s.url}) · ${s.company}, ${s.place}`,
    `  > ${md(s.quote)}`,
  ];
  if (r) {
    lines.push(
      `  - Researcher: confidence ${pct(r.confidence)}. ${md(r.reason)}`,
    );
  }
  if (f) {
    lines.push(
      `- **Forecast (Y′)** (frozen ${f.ts.replace('T', ' ').slice(0, 19)} UTC): ${f.buyer} will tender “${md(f.tender)}”`,
      `  - Y′ = ${formula(f)}, interval ${f.from} … ${f.to}, confidence ${pct(f.confidence)}`,
      `  - CPV ${f.cpv.join(', ') || '—'}${f.keywords.length ? ` · (Y) searched by “${f.keywords.join('”, “')}”` : ''}`,
    );
    const place = places.get(f.id);
    if (place) {
      lines.push(
        `  - Place: ${place.label} (${place.precision}, geocoded from “${place.query}”, ${place.lat.toFixed(4)}, ${place.lon.toFixed(4)})`,
      );
    }
  }
  if (v) {
    const n = v.notice;
    lines.push(
      `- **Actual tender (Y):** ${VERDICT[v.verdict]}${n ? `: ${n.url ? `[${n.id}](${n.url})` : n.id} (${n.kind === 'prior_info' ? 'prior information notice' : 'call for competition'}), ${n.date}, ${md(n.buyer)}: “${md(n.title)}”` : ''}`,
    );
    if (v.errorDays !== null) {
      lines.push(
        `  - Error (Y) − (Y′) = ${v.errorDays > 0 ? '+' : ''}${v.errorDays} days · lead from (X): ${n ? daysBetween(s.date, n.date) : '—'} days`,
      );
    }
    lines.push(`  - Judge: ${md(v.reason)}`);
  }
  return lines.join('\n');
}

const daysBetween = (a: string, b: string) =>
  Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);

function render(report: RunReport): string {
  const { input } = report;
  places = new Map(report.places.map((p) => [p.forecastId, p]));
  const research = new Map(report.research.map((r) => [r.hypothesisId, r]));
  const forecastBySignal = new Map(
    report.forecasts.map((f) => [f.signalId, f]),
  );
  const validation = new Map(report.validations.map((v) => [v.forecastId, v]));
  const hypothesis = new Map(report.hypotheses.map((h) => [h.id, h]));
  const signals = report.research.flatMap((r) => r.signals);
  const keptSignals = report.research
    .filter((r) => r.kept)
    .reduce((n, r) => n + r.signals.length, 0);
  const count = (verdict: Verdict) =>
    report.validations.filter((v) => v.verdict === verdict).length;

  const out: string[] = [
    `# POTUZHNI run ${report.runId}`,
    '',
    `| Sphere | Domain | Countries | As-of date (C) | Started | Cost |`,
    `|---|---|---|---|---|---|`,
    `| CPV ${input.cpvPrefix} · ${cpvDivisionName(input.cpvPrefix) ?? ''} | ${input.domain || '—'} | ${describeCountries(input.countries, countryName)} | ${input.asOf} | ${report.startedAt.replace('T', ' ').slice(0, 16)} UTC | $${report.costUsd.toFixed(4)} |`,
    '',
    `**Pipeline:** ${report.hypotheses.length} hypotheses → ${report.research.length} researched → ${report.research.filter((r) => r.kept).length} kept → ${keptSignals} signals (X) → ${report.forecasts.length} forecasts (Y′, frozen) → ${count('hit')} hit · ${count('early')} early · ${count('late')} late · ${count('no_match')} no match · ${count('before_c')} due before C · ${count('not_due')} not due yet · ${count('no_coverage')} without a tender source.`,
    '',
    'Rules: signals (X) are published before the as-of date (C) (checked by code against the source); forecasts are saved before any tender after (C) is read; the actual tender (Y) is the first public notice of the matching project (TED or the dataset) after (C).',
    '',
  ];

  const proven = report.forecasts.filter((f) =>
    Boolean(validation.get(f.id)?.notice),
  );
  out.push(`## Proven cases (${proven.length})`, '');
  if (!proven.length) out.push('None in this run.', '');
  for (const f of proven) {
    const s = signals.find((x) => x.id === f.signalId);
    const h = hypothesis.get(f.hypothesisId);
    if (!s || !h) continue;
    out.push(`### ${f.buyer}: ${md(f.tender)}`, '');
    out.push(chainBlock(h, research.get(h.id), s, f, validation.get(f.id)), '');
  }

  out.push('## Kept hypotheses', '');
  for (const r of report.research.filter((x) => x.kept)) {
    const h = hypothesis.get(r.hypothesisId);
    if (!h) continue;
    out.push(`### ${h.id}: ${md(h.event)}`, '');
    for (const s of r.signals) {
      const f = forecastBySignal.get(s.id);
      out.push(
        chainBlock(h, r, s, f, f ? validation.get(f.id) : undefined),
        '',
      );
    }
  }

  out.push('## Other hypotheses', '');
  out.push('| | Hypothesis | Prior | Research |', '|---|---|---|---|');
  for (const h of report.hypotheses) {
    const r = research.get(h.id);
    if (r?.kept) continue;
    out.push(
      `| ${h.id} | ${md(h.event)} | ${pct(h.prior)} | ${r ? `dropped at ${pct(r.confidence)}: ${md(r.reason)}` : 'not researched'} |`,
    );
  }
  out.push('');
  return out.join('\n');
}

const ids = process.argv.slice(2);
if (!ids.length) throw new Error('Usage: export <runId> [<runId> …]');
const dir = path.join(workspaceRoot, 'docs', 'runs');
await mkdir(dir, { recursive: true });
for (const id of ids) {
  const report = await loadReport(id);
  if (!report) throw new Error(`No run ${id}`);
  const file = path.join(dir, `${id}.md`);
  await writeFile(file, render(report));
  console.log(`Wrote ${path.relative(workspaceRoot, file)}`);
}
