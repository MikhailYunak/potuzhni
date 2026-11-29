import {
  describeArea,
  onlyCountries,
  type Hypothesis,
  type Research,
  type RunInput,
  type Signal,
} from '@org/contracts';
import { isStepCount, Output, ToolLoopAgent, tool } from 'ai';
import { z } from 'zod';
import { costOf, getModel } from '../ai/model.js';
import { config } from '../config/config.js';
import { isOfficialUrl } from '../search/official.js';
import { readPage } from '../search/read-page.js';
import { searchWeb, type WebResult } from '../search/web-search.js';
import { sphereName } from './sphere.js';
import { addMonths, clamp, countryName, errorText, now } from './util.js';

// 2 · Researcher: searches the web for real instances X of a hypothesis,
// published before C. Code, not the model, enforces the date rule and that
// every signal comes from a result the search actually returned.

/** Paid web searches left in a run; cached answers are free. */
export class SearchBudget {
  constructor(public left: number) {}
}

const FoundSchema = z.object({
  confidence: z
    .number()
    .describe(
      'Confidence 0–1 that the hypothesis holds now: 0.1–0.3 nothing concrete found; 0.4–0.5 related but vague; 0.6–0.8 at least one concrete dated event with a named organisation that fits the chain; 0.9 several.',
    ),
  reason: z.string().describe('One or two sentences: why this confidence.'),
  signals: z
    .array(
      z.object({
        date: z
          .string()
          .describe(
            'Publication date of the source, YYYY-MM-DD. Empty if unknown.',
          ),
        title: z.string().describe('Short title of the event.'),
        url: z
          .string()
          .describe('URL of the source, exactly as returned by the search.'),
        quote: z
          .string()
          .describe(
            'A sentence copied word for word from the snippet or page.',
          ),
        company: z
          .string()
          .describe('The company or public body behind the event.'),
        place: z.string().describe('Municipality or region.'),
      }),
    )
    .describe('Up to 3 concrete events X, best first. Empty if none.'),
});

const normalizeUrl = (value: string) => {
  try {
    const url = new URL(value.trim());
    url.hash = '';
    return url.href.replace(/\/$/, '');
  } catch {
    return value.trim();
  }
};

export type ResearchProgress = (message: string) => void;

export async function researchHypothesis(
  hypothesis: Hypothesis,
  input: RunInput,
  budget: SearchBudget,
  progress: ResearchProgress = () => {},
): Promise<{ research: Research; costUsd: number }> {
  const C = input.asOf;
  // Older events have usually led to their tender before C already.
  const windowFrom = addMonths(C, -config.policy.signalWindowMonths);
  const seen = new Map<string, WebResult>();
  let searches = 0;
  let pages = 0;
  /** Search results dropped because they are not official sources. */
  let unofficial = 0;

  const tools = {
    webSearch: tool({
      description: `Google search limited to pages dated ${windowFrom} … before ${C}. Returns title, url, snippet and Google's date.`,
      inputSchema: z.object({
        query: z.string().describe('3–8 words, local language or English.'),
        country: z
          .string()
          .describe(
            'ISO 3166 two-letter code of the country to search in, e.g. "DE": Google then returns that country\'s results. Empty for no country.',
          ),
      }),
      execute: async ({ query, country }) => {
        if (searches >= config.limits.queriesPerHypothesis) {
          return { error: 'Search limit reached. Answer with what you have.' };
        }
        if (budget.left <= 0) {
          return { error: 'The run has no searches left. Answer now.' };
        }
        searches += 1;
        // One-country runs always search that country; other runs search
        // the country the agent names.
        const gl =
          onlyCountries(input) && input.countries.length === 1
            ? input.countries[0]
            : /^[A-Za-z]{2}$/.test(country.trim())
              ? country.trim().toUpperCase()
              : undefined;
        progress(
          `${hypothesis.id}: searching "${query}"${gl ? ` in ${gl}` : ''}`,
        );
        try {
          const { results, hit } = await searchWeb(query, {
            from: windowFrom,
            before: C,
            country: gl,
          });
          if (!hit) budget.left -= 1;
          // Only official sources reach the agent; the rest is dropped here.
          const checks = await Promise.all(
            results.map((r) => isOfficialUrl(r.url)),
          );
          const official = results.filter((_, i) => checks[i]);
          unofficial += results.length - official.length;
          for (const r of official) seen.set(normalizeUrl(r.url), r);
          return {
            results: official,
            ...(official.length < results.length
              ? {
                  note: `${results.length - official.length} results from non-official sites were removed.`,
                }
              : {}),
          };
        } catch (error) {
          return { error: errorText(error) };
        }
      },
    }),
    readPage: tool({
      description:
        'Read a page from the search results: its declared publication date and main text.',
      inputSchema: z.object({ url: z.string() }),
      execute: async ({ url }) => {
        if (!seen.has(normalizeUrl(url))) {
          return { error: 'Only URLs returned by webSearch can be read.' };
        }
        if (pages >= config.limits.pagesPerHypothesis) {
          return { error: 'Page limit reached. Answer with what you have.' };
        }
        pages += 1;
        progress(`${hypothesis.id}: reading ${new URL(url).hostname}`);
        try {
          const page = await readPage(url);
          return {
            title: page.title,
            published: page.published,
            text: page.text,
          };
        } catch (error) {
          return { error: errorText(error) };
        }
      },
    }),
  };

  const agent = new ToolLoopAgent({
    model: getModel('researcher'),
    instructions: `You are the Researcher of POTUZHNI. You get a hypothesis: a kind of public event X that leads to a public tender. Find real, concrete instances of X in ${describeArea(input, countryName)}.

Rules:
- Today is ${C} (date C). Only use sources published before ${C}; ignore anything about later events.
- Only events published from ${windowFrom} to ${C}: older ones have probably led to tenders already.
- A good X names an organisation, a place and a date, and fits the chain of the hypothesis. Exclude projects whose construction or procurement has already started.
- Use at most ${config.limits.queriesPerHypothesis} searches and ${config.limits.pagesPerHypothesis} page reads. Read a page when the snippet lacks the date or the facts.
- The date of a signal is the publication date of its source (from the page or Google's date). Leave it empty if you cannot see it.
- Only official sources are returned: the sites of governments, agencies, municipalities, wellbeing counties and their decision systems, and the EU. Write queries that find their documents: council and board decisions, meeting minutes, budgets and investment plans, zoning plans, permits, grant decisions.
- Copy the quote word for word. Never invent URLs, names or dates.${
      onlyCountries(input) && input.countries.length === 1
        ? ''
        : `
- The area is ${describeArea(input, countryName)}. Search country by country: pick the countries of the area where this event is most likely and best reported, give each search its country code and write the query in that country's language (e.g. German for DE, Polish for PL, Japanese for JP). Use a different country for each search.
- Only keep events inside the area. Ignore results from other countries.`
    }
Then answer with the structured result.`,
    tools,
    stopWhen: isStepCount(
      config.limits.queriesPerHypothesis + config.limits.pagesPerHypothesis + 3,
    ),
    output: Output.object({ schema: FoundSchema }),
    maxOutputTokens: 4_000,
  });

  const prompt = [
    `Sphere: CPV ${input.cpvPrefix} · ${sphereName(input.cpvPrefix)}${input.domain ? ` · domain: ${input.domain}` : ''}`,
    `Hypothesis ${hypothesis.id}: ${hypothesis.event}`,
    `Chain: ${hypothesis.chain.join(' → ')}`,
    `Lead time: ${hypothesis.leadMonths.min}–${hypothesis.leadMonths.max} months`,
    `Brief: ${hypothesis.brief}`,
    `Suggested queries: ${hypothesis.queries.map((q) => `"${q}"`).join(', ')}`,
  ].join('\n');

  const result = await agent.generate({ prompt });
  const found = result.output;

  // Code checks: a known URL, a date inside the window, before C.
  let dropped = 0;
  const signals: Signal[] = [];
  for (const s of found.signals.slice(0, 3)) {
    const source = seen.get(normalizeUrl(s.url));
    const date = /^\d{4}-\d{2}-\d{2}$/.test(s.date) ? s.date : source?.date;
    if (!source || !date || date >= C || date < windowFrom) {
      dropped += 1;
      continue;
    }
    signals.push({
      id: `${hypothesis.id}-x${signals.length + 1}`,
      hypothesisId: hypothesis.id,
      date,
      title: s.title,
      url: source.url,
      quote: s.quote,
      company: s.company,
      place: s.place,
    });
  }

  const confidence = clamp(
    signals.length ? found.confidence : Math.min(found.confidence, 0.3),
    0,
    1,
  );
  return {
    research: {
      hypothesisId: hypothesis.id,
      confidence,
      kept: signals.length > 0 && confidence >= config.policy.keepThreshold,
      reason: unofficial
        ? `${found.reason} (${unofficial} non-official search results removed.)`
        : found.reason,
      signals,
      searches,
      dropped,
      ts: now(),
    },
    costUsd: costOf(result),
  };
}
