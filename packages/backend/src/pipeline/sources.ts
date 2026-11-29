import {
  describeArea,
  type Hypothesis,
  onlyCountries,
  type Research,
  type RunInput,
  type Signal,
} from '@org/contracts';
import { generateText, Output } from 'ai';
import { z } from 'zod';
import { costOf, getModel } from '../ai/model.js';
import { tedCountries, type TedRecord, tedRecords } from '../search/ted.js';
import { sphereName } from './sphere.js';
import { addMonths, clamp, countryName, now } from './util.js';

// Official records: code, not a model, collects structured public records
// published before C, and a model only reads them and picks the relevant
// ones by id. No model searches anything here.
//   - TED prior information notices: procurements a buyer has announced.
//   - TED contract awards whose contract ends within a year after C: a
//     recurring purchase (services, supplies) is re-tendered before it ends.

const MAX_RECORDS = 20;
const MAX_PICKS = 6;

const tedDate = (day: string) => day.replaceAll('-', '');
const phrase = (value: string) =>
  `"${value
    .replace(/["\\()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()}"`;

/** CPV prefix → TED term ("45" → 45*, "4521" → 4521*). */
const cpvTerm = (prefix: string) =>
  prefix.length >= 8 ? prefix : `${prefix}*`;

function scope(input: RunInput): string[] {
  const parts = [`classification-cpv IN (${cpvTerm(input.cpvPrefix)})`];
  const countries = onlyCountries(input) ? tedCountries(input.countries) : [];
  if (countries.length) {
    parts.push(
      countries.length === 1
        ? `buyer-country=${countries[0]}`
        : `buyer-country IN (${countries.join(' ')})`,
    );
  }
  if (input.city) parts.push(`buyer-city~${phrase(input.city)}`);
  return parts;
}

export interface OfficialRecords {
  plans: TedRecord[];
  contractEnds: TedRecord[];
}

/** Official records published before C for the run's sphere and area. */
export async function collectOfficialRecords(
  input: RunInput,
): Promise<OfficialRecords> {
  const C = input.asOf;
  const base = scope(input);
  const plans = await tedRecords(
    [
      ...base,
      'notice-type IN (pin-only pin-buyer pin-rtl pin-tran)',
      `publication-date>=${tedDate(addMonths(C, -12))}`,
      `publication-date<${tedDate(C)}`,
    ].join(' AND ') + ' SORT BY publication-date DESC',
    MAX_RECORDS,
  );
  // A works contract (CPV 45) that ends is not bought again.
  const recurring = !input.cpvPrefix.startsWith('45');
  const contractEnds = recurring
    ? await tedRecords(
        [
          ...base,
          'notice-type IN (can-standard can-social can-desg)',
          `publication-date<${tedDate(C)}`,
          `contract-duration-end-date-lot>=${tedDate(C)}`,
          `contract-duration-end-date-lot<=${tedDate(addMonths(C, 12))}`,
        ].join(' AND ') + ' SORT BY publication-date DESC',
        MAX_RECORDS,
      )
    : [];
  return {
    plans: plans.filter((r) => r.date < C),
    contractEnds: contractEnds.filter((r) => r.date < C && r.contractEnd),
  };
}

const PicksSchema = z.object({
  picks: z
    .array(
      z.object({
        recordId: z.string().describe('The id of a record from the list.'),
        relevance: z
          .number()
          .describe(
            '0–1: how likely it leads to a tender the supplier can bid for.',
          ),
        reason: z.string().describe('One sentence, citing the record.'),
      }),
    )
    .describe(`Up to ${MAX_PICKS} records, most relevant first.`),
});

function describe(r: TedRecord, kind: 'plan' | 'contract_end'): string {
  return [
    `id=${r.id}`,
    kind === 'plan'
      ? 'prior information notice'
      : `contract award, contract ends ${r.contractEnd}`,
    `published ${r.date}`,
    `buyer: ${r.buyer}${r.city ? ` (${r.city})` : ''}`,
    r.title,
    `CPV ${r.cpv.slice(0, 4).join(', ')}`,
    r.description.slice(0, 250),
  ].join(' | ');
}

export interface SourceResult {
  hypotheses: Hypothesis[];
  research: Research[];
  /** Records the analyst read. */
  read: number;
  costUsd: number;
}

/**
 * Collects the official records, lets a model pick the relevant ones, and
 * returns them as signals (X) under two fixed hypotheses. Picks that do not
 * name a listed record are dropped by code.
 */
export async function officialSignals(input: RunInput): Promise<SourceResult> {
  const { plans, contractEnds } = await collectOfficialRecords(input);
  const ts = now();
  const empty: SourceResult = {
    hypotheses: [],
    research: [],
    read: 0,
    costUsd: 0,
  };
  const all = [
    ...plans.map((r) => ({ r, kind: 'plan' as const })),
    ...contractEnds.map((r) => ({ r, kind: 'contract_end' as const })),
  ];
  if (!all.length) return empty;

  const result = await generateText({
    model: getModel('analyst'),
    instructions: `You read official public procurement records and pick the ones most likely to lead to a tender a supplier in the sphere can bid for. Use only the records given; never add facts. Prefer concrete projects or purchases with a named buyer over general frameworks.`,
    prompt: [
      `Sphere: CPV ${input.cpvPrefix} · ${sphereName(input.cpvPrefix)}${input.domain ? ` · domain: ${input.domain}` : ''}`,
      `Area: ${describeArea(input, countryName)}`,
      `As-of date (C): ${input.asOf}`,
      '',
      'Records:',
      ...all.map(({ r, kind }) => `- ${describe(r, kind)}`),
    ].join('\n'),
    output: Output.object({ schema: PicksSchema }),
    maxOutputTokens: 2_000,
  });

  const byId = new Map(all.map((a) => [a.r.id, a]));
  const picks = result.output.picks
    .filter((p) => byId.has(p.recordId.trim()))
    .slice(0, MAX_PICKS);

  const hypotheses: Hypothesis[] = [];
  const research: Research[] = [];
  for (const kind of ['plan', 'contract_end'] as const) {
    const mine = picks.filter(
      (p) => byId.get(p.recordId.trim())?.kind === kind,
    );
    const available = kind === 'plan' ? plans.length : contractEnds.length;
    if (!available) continue;
    const hypothesis: Hypothesis =
      kind === 'plan'
        ? {
            id: 'src-plan',
            event:
              'A buyer publishes a prior information notice: an official plan to procure (TED)',
            chain: [
              'Prior information notice published',
              'Market consultation or design',
              'Call for competition',
            ],
            buyers: [],
            products: [],
            cpv: [input.cpvPrefix.padEnd(8, '0')],
            leadMonths: { min: 1, max: 12 },
            brief: 'Official TED records collected by code before C.',
            queries: [],
            prior: 0.9,
            ts,
          }
        : {
            id: 'src-renewal',
            event:
              'A current contract ends: the buyer re-tenders the recurring purchase before it ends (TED award notices)',
            chain: [
              'Contract awarded with an end date',
              'Contract nearing its end',
              'New call for competition',
            ],
            buyers: [],
            products: [],
            cpv: [input.cpvPrefix.padEnd(8, '0')],
            leadMonths: { min: 1, max: 12 },
            brief: 'Official TED records collected by code before C.',
            queries: [],
            prior: 0.85,
            ts,
          };
    const signals: Signal[] = mine.map((p, i) => {
      const { r } = byId.get(p.recordId.trim()) as { r: TedRecord };
      return {
        id: `${hypothesis.id}-x${i + 1}`,
        hypothesisId: hypothesis.id,
        date: r.date,
        title: r.title,
        url: r.url ?? `https://ted.europa.eu/en/notice/-/detail/${r.id}`,
        quote:
          kind === 'contract_end'
            ? `Contract ends on ${r.contractEnd}. ${r.description.slice(0, 300)}`
            : r.description.slice(0, 400) || r.title,
        company: r.buyer,
        place: r.city ?? describeArea(input, countryName),
      };
    });
    const confidence = mine.length
      ? clamp(mine.reduce((n, p) => n + p.relevance, 0) / mine.length, 0, 1)
      : 0;
    hypotheses.push(hypothesis);
    research.push({
      hypothesisId: hypothesis.id,
      confidence: Math.round(confidence * 100) / 100,
      kept: signals.length > 0,
      reason: `${available} official TED ${kind === 'plan' ? 'prior information notices' : 'contracts ending within a year after C'} before C; the analyst picked ${signals.length}: ${mine.map((p) => p.reason).join(' ')}`,
      signals,
      searches: 0,
      dropped: result.output.picks.length - picks.length,
      ts,
    });
  }
  return { hypotheses, research, read: all.length, costUsd: costOf(result) };
}
