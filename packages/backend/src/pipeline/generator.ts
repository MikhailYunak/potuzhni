import {
  describeArea,
  onlyCountries,
  type Hypothesis,
  type RunInput,
} from '@org/contracts';
import { generateText, Output } from 'ai';
import { z } from 'zod';
import { costOf, getModel } from '../ai/model.js';
import { config } from '../config/config.js';
import { sphereName } from './sphere.js';
import { clamp, countryName, now } from './util.js';

// 1 · Hypothesis Generator: many concrete, searchable events X that lead,
// directly or through a chain of steps, to a tender in the sphere.

const GeneratedSchema = z.object({
  hypotheses: z.array(
    z.object({
      event: z
        .string()
        .describe(
          'The concrete public event to look for, e.g. "A developer or investor acquires land zoned for construction".',
        ),
      chain: z
        .array(z.string())
        .describe('Event → … → tender, one short link per item, 3–7 links.'),
      buyers: z
        .array(z.string())
        .describe('Who would publish the tender (types of public buyers).'),
      products: z
        .array(z.string())
        .describe('What the tender would buy, in words.'),
      cpv: z
        .array(z.string())
        .describe('CPV codes (8 digits) of those products, inside the sphere.'),
      leadMonthsMin: z
        .number()
        .describe('Earliest months from event to tender.'),
      leadMonthsMax: z.number().describe('Latest months from event to tender.'),
      brief: z
        .string()
        .describe(
          'Instructions for a web researcher: what to find, which sources and languages, what to prioritise and what to exclude. 3–6 sentences.',
        ),
      queries: z
        .array(z.string())
        .describe(
          'Google queries, 3–8 words each, in the local languages and English, that find such events. No dates or years in them.',
        ),
      prior: z
        .number()
        .describe(
          'Your confidence 0–1 that such events exist and lead to tenders.',
        ),
    }),
  ),
});

function instructions(): string {
  const { minLeadMonths, maxLeadMonths } = config.policy;
  return `You are the Hypothesis Generator of POTUZHNI, a system that predicts public tenders before they are published.

Given a sphere (a CPV division or group), an optional domain and countries, write hypotheses: concrete public events X that lead to a public tender in the sphere, directly or indirectly through several steps (butterfly effect). The lead time from X to the tender must be ${minLeadMonths}–${maxLeadMonths} months.

Good hypotheses:
- name an event that is reported in public sources with a date (news, municipal meeting minutes, council decisions, land allocation decisions, budgets, grant decisions, corporate announcements, permits, zoning plans);
- are diverse: cover different mechanisms, not variations of one;
- include non-obvious, indirect chains, not only "a buyer announces a tender";
- give a chain where each link is a real-world step (e.g. land acquisition → feasibility → architectural planning → construction permit → contractor selection → material procurement);
- give queries a researcher can type into Google to find recent instances in official documents: council and board decisions, meeting minutes, budgets, investment plans, zoning plans, permits, grant decisions (only public bodies' sites are searched).

Do not include events that are already tenders or procurement notices.`;
}

export async function generateHypotheses(
  input: RunInput,
  count = config.limits.hypotheses,
): Promise<{ hypotheses: Hypothesis[]; costUsd: number }> {
  const countries = describeArea(input, countryName);
  const prompt = [
    `Sphere: CPV ${input.cpvPrefix} · ${sphereName(input.cpvPrefix)}`,
    input.domain ? `Domain inside the sphere: ${input.domain}` : null,
    `Countries: ${countries}`,
    onlyCountries(input) && input.countries.length === 1
      ? null
      : `The area spans several countries: write each query for one named country of ${countries}, in that country's language (e.g. "Bebauungsplan beschlossen Wohngebiet" for Germany), and name in the brief the countries where the event is most common.`,
    `As-of date C: ${input.asOf}. The researcher will look for events published before it.`,
    '',
    `I want to sell into this sphere${input.domain ? ` (${input.domain})` : ''}. Generate ${count} hypotheses of concrete events that can lead to demand for it in ${countries}, with prompts and queries to search for them on the web. Lead time ${config.policy.minLeadMonths}–${config.policy.maxLeadMonths} months.`,
  ]
    .filter((line) => line !== null)
    .join('\n');

  const result = await generateText({
    model: getModel('generator'),
    instructions: instructions(),
    prompt,
    output: Output.object({ schema: GeneratedSchema }),
    maxOutputTokens: 16_000,
  });

  const ts = now();
  const { minLeadMonths, maxLeadMonths } = config.policy;
  const hypotheses = result.output.hypotheses
    .slice(0, count)
    .map((h, index): Hypothesis => {
      const min = clamp(
        Math.round(h.leadMonthsMin),
        minLeadMonths,
        maxLeadMonths,
      );
      const max = clamp(Math.round(h.leadMonthsMax), min, maxLeadMonths);
      return {
        id: `h${index + 1}`,
        event: h.event,
        chain: h.chain,
        buyers: h.buyers,
        products: h.products,
        cpv: h.cpv
          .filter((code) => /^\d{8}$/.test(code.slice(0, 8)))
          .map((c) => c.slice(0, 8)),
        leadMonths: { min, max },
        brief: h.brief,
        queries: h.queries.filter((q) => q.trim()).slice(0, 4),
        prior: clamp(h.prior, 0, 1),
        ts,
      };
    });
  return { hypotheses, costUsd: costOf(result) };
}
