import type {
  Forecast,
  Hypothesis,
  Research,
  RunInput,
  Signal,
} from '@org/contracts';
import { generateText, Output } from 'ai';
import { z } from 'zod';
import { costOf, getModel } from '../ai/model.js';
import {
  EXPERT_CONFIDENCE_FACTOR,
  MAX_ADJUSTMENT_SHARE,
  MILESTONE_KINDS,
  MILESTONES,
} from '../config/milestones.js';
import { historicalDelay } from './history.js';
import { sphereName } from './sphere.js';
import { addDays, clamp, daysBetween, now } from './util.js';

// 3 · Forecaster: from a confirmed signal X to a predicted tender Y′.
// The model names the buyer, the tender, its CPV, the kind of event and the
// adjustments; code computes Y′ = x + delay + Σ adjustments and the interval,
// so the number is always reproducible from the record.

const PlanSchema = z.object({
  buyer: z
    .string()
    .describe(
      'The public organisation expected to publish the tender (often the company or body in the signal, or the municipality that must act next).',
    ),
  tender: z.string().describe('What the tender will buy, in one line.'),
  cpv: z.array(z.string()).describe('1–3 CPV codes (8 digits) of the tender.'),
  keywords: z
    .array(z.string())
    .describe(
      '1–3 distinctive words that a tender notice for this project would contain: the site, district or project name (e.g. "Kaukajärvi"), not generic words.',
    ),
  place: z
    .object({
      city: z
        .string()
        .describe(
          'The municipality or city where the project is, e.g. "Padasjoki".',
        ),
      address: z
        .string()
        .describe(
          'The street address, site or district the source names (e.g. "Pappilanmäki"), else "".',
        ),
      region: z
        .string()
        .describe(
          'The state, county or province of that city (e.g. "County Cork", "California", "Päijät-Häme"), else "".',
        ),
      country: z
        .string()
        .describe('ISO 3166 two-letter code of the country, e.g. "FI".'),
    })
    .describe('Where the project is, from the signal.'),
  kind: z
    .enum(MILESTONE_KINDS)
    .describe('The kind of event X, to pick the historical delay.'),
  stated: z
    .object({
      date: z
        .string()
        .describe(
          'YYYY-MM-DD when the TENDER is expected, derived from a time the source states (e.g. "procurement in 2028" → 2028-06-30; "construction starts autumn 2026" → about 3 months earlier, 2026-07-01). Empty if the source states no time.',
        ),
      text: z
        .string()
        .describe(
          'The words of the source that state the time. Empty if none.',
        ),
    })
    .describe(
      'A time for the tender stated in the signal or research, if any.',
    ),
  adjustments: z
    .array(
      z.object({
        factor: z
          .string()
          .describe('A confirmed project condition, e.g. "Financing secured".'),
        days: z
          .number()
          .describe(
            'Days it moves the tender: negative = sooner, positive = later.',
          ),
      }),
    )
    .describe('0–4 adjustments, each backed by the signal text.'),
  confidence: z
    .number()
    .describe(
      '0–1: how likely a matching tender is published in the interval.',
    ),
  why: z.string().describe('One or two sentences explaining the forecast.'),
});

const table = Object.entries(MILESTONES)
  .map(([kind, m]) => `- ${kind}: ${m.label}, median ${m.medianDays} days`)
  .join('\n');

export async function forecastSignal(
  signal: Signal,
  hypothesis: Hypothesis,
  research: Research,
  input: RunInput,
): Promise<{ forecast: Forecast; costUsd: number }> {
  const result = await generateText({
    model: getModel('forecaster'),
    instructions: `You are the Forecaster of POTUZHNI. From a dated public event X you predict the public tender Y it leads to.
Identify the purchasing organisation in the causal chain, the tender's products and CPV codes, and the kind of event X. The delay comes from this table of median delays X → tender:
${table}
If the source states when the purchase, construction or tender will happen, give it in the stated field: it overrides the typical delay. Otherwise add adjustments only for project conditions the signal confirms (financing secured, permit granted, construction-ready land); each moves the date by days. Use only information available before ${input.asOf}.`,
    prompt: [
      `Sphere: CPV ${input.cpvPrefix} · ${sphereName(input.cpvPrefix)}${input.domain ? ` · domain: ${input.domain}` : ''}`,
      `Hypothesis: ${hypothesis.event}`,
      `Chain: ${hypothesis.chain.join(' → ')}`,
      `Expected products: ${hypothesis.products.join('; ')} (CPV ${hypothesis.cpv.join(', ')})`,
      '',
      `Signal X (${signal.date}): ${signal.title}`,
      `Organisation: ${signal.company} · ${signal.place}`,
      `Quote: "${signal.quote}"`,
      `Source: ${signal.url}`,
      `Researcher: ${research.reason}`,
    ].join('\n'),
    output: Output.object({ schema: PlanSchema }),
    maxOutputTokens: 2_000,
  });

  const plan = result.output;
  const milestone = MILESTONES[plan.kind];
  const stated =
    /^\d{4}-\d{2}-\d{2}$/.test(plan.stated.date) &&
    plan.stated.date > signal.date &&
    plan.stated.text.trim()
      ? plan.stated
      : null;
  // Past cases before C when there are enough, else the expert table.
  const history = await historicalDelay(plan.kind, input);
  const base = history?.medianDays ?? milestone.medianDays;
  const spread = history?.spreadDays ?? milestone.spreadDays;
  const basis = history
    ? `historical median of ${history.source}`
    : 'expert median, too few past cases';
  const cap = Math.round(base * MAX_ADJUSTMENT_SHARE);
  const adjustments = plan.adjustments.slice(0, 4).map((a) => ({
    factor: a.factor,
    days: Math.round(clamp(a.days, -cap, cap)),
  }));
  const total = clamp(
    adjustments.reduce((sum, a) => sum + a.days, 0),
    -cap,
    cap,
  );
  // A time the source states wins over any typical delay.
  const date = stated ? stated.date : addDays(signal.date, base + total);

  const forecast: Forecast = {
    id: `${signal.id}-y`,
    signalId: signal.id,
    hypothesisId: hypothesis.id,
    buyer: plan.buyer,
    tender: plan.tender,
    cpv: plan.cpv
      .map((code) => code.slice(0, 8))
      .filter((code) => /^\d{8}$/.test(code))
      .slice(0, 3),
    keywords: plan.keywords
      .map((k) => k.trim())
      .filter(Boolean)
      .slice(0, 3),
    place: plan.place.city.trim()
      ? {
          city: plan.place.city.trim(),
          address: plan.place.address.trim() || null,
          region: plan.place.region.trim() || null,
          country: /^[A-Za-z]{2}$/.test(plan.place.country.trim())
            ? plan.place.country.trim().toUpperCase()
            : null,
        }
      : null,
    kind: plan.kind,
    signalDate: signal.date,
    baseDelayDays: stated ? daysBetween(signal.date, stated.date) : base,
    delaySource: stated ? 'stated' : history ? 'historical' : 'expert',
    sample: stated ? 0 : (history?.sample ?? 0),
    adjustments: stated ? [] : adjustments,
    date,
    from: addDays(date, -spread),
    to: addDays(date, spread),
    // The expert table is a fallback, so its confidence is lowered.
    confidence:
      Math.round(
        clamp(plan.confidence, 0, 1) *
          research.confidence *
          (stated || history ? 1 : EXPERT_CONFIDENCE_FACTOR) *
          100,
      ) / 100,
    why: stated
      ? `${milestone.label}: the source states “${stated.text.trim()}” → tender ${date}. ${plan.why}`
      : `${milestone.label}: ${signal.date} + ${base} days (${basis})${adjustments.map((a) => ` ${a.days >= 0 ? '+' : '−'} ${Math.abs(a.days)} (${a.factor})`).join('')} = ${date}. ${plan.why}`,
    ts: now(),
  };
  return { forecast, costUsd: costOf(result) };
}
