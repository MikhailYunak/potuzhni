// Route B handoff: generator plan -> search tool -> Evidence for the reviewer ->
// review and forecast. The search tool and every model are mocked.
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  agentInputSchema,
  containsQuote,
  evidenceSchema,
} from '../src/agents/contracts.js';
import { generatePlan } from '../src/agents/generator.js';
import {
  hypothesisText,
  runPlanSearches,
  sourceExcerpt,
  toSearchExport,
} from '../src/agents/search-handoff.js';
import type { RunAgent } from '../src/agents/structured.js';
import {
  collectCandidates,
  reviewAndForecast,
} from '../src/agents/workflow.js';
import { BudgetExceededError, RunBudget } from '../src/ai/budget.js';
import type { SearchToolOptions } from '../src/search-tool/index.js';
import type { Row } from '../src/search-tool/util.js';

const input = agentInputSchema.parse({
  route: 'B',
  asOf: '2026-06-01',
  countries: ['FI'],
  products: [{ id: 'mri', name: 'MRI scanners', cpvs: ['33113100'] }],
});
const idea = (n: number) => ({
  productId: 'mri',
  country: 'FI',
  cpv: '33113100',
  buyerType: 'Wellbeing services county',
  purchaseScope: 'Replacement MRI scanner',
  pattern: 'external_event',
  mechanism: `Mechanism ${n}: ageing scanner replaced in the investment plan`,
  falsifier: 'The scanner was already bought or is bundled.',
  evidenceIds: [],
  publicSearch: {
    publisher: 'County board',
    documentOrEvent: 'Investment plan',
    observableCheck: 'The plan names an MRI replacement',
    queries: [`hyvinvointialue magneettikuvauslaite uusinta ${n}`],
  },
});
const budget = () =>
  new RunBudget({ runUsd: 1, totalUsd: 1e9 }, undefined, 'unused-spend.json');

const quote = 'Magneettikuvauslaite uusitaan vuonna 2026 keskussairaalassa.';
const dateQuote = 'Julkaistu 13.8.2025';
const anchorQuote = 'Uusi laite otetaan käyttöön 1.12.2026.';
const filler = 'Muuta tekstiä sairaalan toiminnasta. '.repeat(600);
const pageText = `${dateQuote}\n${filler}\n${quote}\n${anchorQuote}\n${filler}`;

/** A search tool report as runSearch returns it, with one finding of each status. */
function report(hypothesisId: string, overrides: Row = {}): Row {
  return {
    run_id: `search-1-${hypothesisId}`,
    hypothesis_id: hypothesisId,
    search_results: 3,
    analysis_complete: true,
    errors: [],
    candidates: 1,
    counter_evidence: 1,
    cost_usd: 0.001,
    sources: [
      {
        id: 'source-1',
        url: 'https://news.example/article',
        final_url: 'https://news.example/article',
        text: pageText,
        content_kind: 'page',
        page_kind: 'html',
        retrieved_at: '2026-11-28T12:00:00.000Z',
      },
      {
        id: 'source-2',
        url: 'https://county.example/minutes.pdf',
        text: '--- page 1 ---\nPöytäkirja 2.2.2025\n--- page 2 ---\nMagneettikuvauslaite hankittiin jo vuonna 2024 rakennusurakan osana.',
        content_kind: 'page',
        page_kind: 'pdf',
        retrieved_at: '2026-11-28T12:00:00.000Z',
      },
      {
        id: 'source-3',
        url: 'https://other.example/',
        text: 'A snippet only.',
        content_kind: 'snippet',
      },
    ],
    findings: [
      {
        id: 'source-1',
        status: 'candidate_needs_review',
        buyer: 'Pirkanmaa wellbeing services county',
        source_publication_date: '2025-08-13',
        source_date_quote: dateQuote,
        signal_quote: quote,
        locator: null,
        timing_anchor: { date: '2026-12-01', quote: anchorQuote },
      },
      {
        id: 'source-2',
        status: 'counter_evidence',
        buyer: 'Pirkanmaa wellbeing services county',
        source_publication_date: '2025-02-02',
        source_date_quote: 'Pöytäkirja 2.2.2025',
        signal_quote:
          'Magneettikuvauslaite hankittiin jo vuonna 2024 rakennusurakan osana.',
        locator: 'page 2',
        timing_anchor: null,
      },
      { id: 'source-3', status: 'research_only', signal_quote: null },
    ],
    ...overrides,
  };
}

async function plan(ideas = [idea(1), idea(2)]) {
  return generatePlan(input, [], async () => ({ ideas }));
}

test('a search report becomes reviewer evidence with traceable quotes', async () => {
  const { hypotheses } = await plan();
  const { handoff, dropped } = toSearchExport(report('h1'), hypotheses[0]);
  assert.deepEqual(dropped, []);
  assert.equal(handoff.hypothesisId, 'h1');
  assert.equal(handoff.toolRunId, 'search-1-h1');
  assert.deepEqual(
    handoff.evidence.map((e) => e.id),
    ['search-1-h1:source-1', 'search-1-h1:source-2'],
  );
  for (const evidence of handoff.evidence) {
    evidenceSchema.parse(evidence);
    assert(evidence.sourceText.length <= 12_000);
    assert(containsQuote(evidence.sourceText, evidence.quote));
    assert(containsQuote(evidence.sourceText, evidence.publicationQuote ?? ''));
    assert.equal(evidence.country, 'FI');
    assert.deepEqual(evidence.cpvs, ['33113100']);
  }
  const [candidate, counter] = handoff.evidence;
  assert(pageText.length > 12_000, 'the long page is cut around the quotes');
  assert.deepEqual(candidate.timingAnchor, {
    date: '2026-12-01',
    quote: anchorQuote,
  });
  assert(containsQuote(candidate.sourceText, anchorQuote));
  assert.equal(counter.locator, 'page 2');
});

test('evidence whose quote is not in its source is dropped, not exported', async () => {
  const { hypotheses } = await plan();
  const broken = report('h1');
  (broken.findings as Row[])[0].signal_quote = 'A sentence nobody published.';
  const { handoff, dropped } = toSearchExport(broken, hypotheses[0]);
  assert.deepEqual(
    handoff.evidence.map((e) => e.id),
    ['search-1-h1:source-2'],
  );
  assert.deepEqual(dropped, [
    { id: 'search-1-h1:source-1', reason: 'quote_not_in_source_passage' },
  ]);
  assert.equal(sourceExcerpt('short text', ['missing']), null);
});

test('every approved hypothesis is searched once; unfinished searches are resumed later', async () => {
  const p = await plan([idea(1), idea(2), { ...idea(3), productId: 'other' }]);
  assert.deepEqual(
    p.hypotheses.map((h) => h.search.status),
    ['ready', 'ready', 'skipped'],
  );
  const calls: SearchToolOptions[] = [];
  const first = await runPlanSearches(p, {
    budget: budget(),
    folder: 'unused',
    search: async (options) => {
      calls.push(options);
      return options.hypothesisId === 'h2'
        ? report('h2', {
            analysis_complete: false,
            errors: [{ code: 'analysis_unavailable_or_invalid' }],
          })
        : report(String(options.hypothesisId));
    },
  });
  assert.deepEqual(
    calls.map((c) => [c.hypothesisId, c.asOf, c.queries]),
    [
      ['h1', '2026-06-01', ['hyvinvointialue magneettikuvauslaite uusinta 1']],
      ['h2', '2026-06-01', ['hyvinvointialue magneettikuvauslaite uusinta 2']],
    ],
  );
  assert.match(String(calls[0].hypothesis), /Mechanism 1/);
  assert.deepEqual(
    first.exports.map((e) => e.hypothesisId),
    ['h1'],
  );
  assert.deepEqual(first.unfinished, { h2: 'search-1-h2' });
  assert.equal(first.runs[1].completed, false);

  const resumed: SearchToolOptions[] = [];
  const second = await runPlanSearches(p, {
    budget: budget(),
    folder: 'unused',
    existing: first.exports,
    unfinished: first.unfinished,
    search: async (options) => {
      resumed.push(options);
      return report('h2');
    },
  });
  assert.deepEqual(
    resumed.map((c) => c.resume),
    ['search-1-h2'],
  );
  assert.deepEqual(
    second.exports.map((e) => e.hypothesisId),
    ['h1', 'h2'],
  );
  assert.deepEqual(second.unfinished, {});
});

test('a search with no results is a completed search with no evidence; a used-up budget stops searching', async () => {
  const p = await plan();
  const result = await runPlanSearches(p, {
    budget: budget(),
    folder: 'unused',
    search: async (options) => {
      if (options.hypothesisId === 'h2')
        throw new BudgetExceededError('run', 0.5, 0.5);
      return report('h1', {
        analysis_complete: false,
        errors: [{ code: 'no_search_results' }],
        sources: [],
        findings: [],
      });
    },
  });
  assert.equal(result.stoppedBy, 'budget');
  assert.deepEqual(result.exports, [
    { hypothesisId: 'h1', toolRunId: 'search-1-h1', evidence: [] },
  ]);
});

test('route B runs end to end: plan, search handoff, independent review and a frozen forecast window', async () => {
  const p = await plan([idea(1)]);
  const { exports } = await runPlanSearches(p, {
    budget: budget(),
    folder: 'unused',
    search: async (options) => report(String(options.hypothesisId)),
  });
  const candidates = collectCandidates(p, exports);
  assert.equal(candidates.length, 2);
  const roles: string[] = [];
  const agent: RunAgent = async (role, _system, payload) => {
    roles.push(role);
    const body = payload as { candidates: { key: string }[] };
    if (role === 'reviewer')
      return {
        reviews: body.candidates.map(({ key }, i) => ({
          key,
          verdict: i === 0 ? 'supported' : 'contradicted',
          timingAnchorSupported: i === 0,
          reason: i === 0 ? 'Dated replacement decision.' : 'Already bought.',
        })),
      };
    return {
      estimates: body.candidates.map(({ key }) => ({
        key,
        window: { from: '2026-07-01', to: '2026-10-31' },
        reason: 'Tender before commissioning on 2026-12-01.',
      })),
    };
  };
  const result = await reviewAndForecast(p, exports, [], agent);
  assert.deepEqual(roles, ['reviewer', 'forecast']);
  assert.deepEqual(
    result.reviews.map((r) => r.verdict),
    ['supported', 'contradicted'],
  );
  assert.equal(result.forecasts.length, 1);
  const [forecast] = result.forecasts;
  assert.equal(forecast.method, 'heuristic');
  assert.equal(forecast.x, '2025-08-13');
  assert.equal(forecast.anchor, '2026-12-01');
  assert.deepEqual([forecast.from, forecast.to], ['2026-07-01', '2026-10-31']);
});

test('the hypothesis text for the search tool carries the mechanism and the falsifier', async () => {
  const { hypotheses } = await plan([idea(1)]);
  const text = hypothesisText(hypotheses[0]);
  assert.match(text, /Wellbeing services county in FI/);
  assert.match(text, /Falsifier: The scanner was already bought/);
  assert(text.length <= 2000);
});

test('exported quotes use the source wording, so the reviewer can trace them', async () => {
  const { hypotheses } = await plan();
  const r = report('h1');
  const source = (r.sources as Row[])[1];
  source.text =
    '--- page 1 ---\nPöytäkirja 2.2.2025\n--- page 2 ---\nMagneettikuvauslaite hankittiin jo vuonna 2024 rakennus-\nurakan osana.';
  const finding = (r.findings as Row[])[1];
  finding.signal_quote =
    'Magneettikuvauslaite hankittiin jo vuonna 2024 rakennusurakan osana.';
  finding.signal_quote_exact =
    'Magneettikuvauslaite hankittiin jo vuonna 2024 rakennus- urakan osana.';
  const { handoff } = toSearchExport(r, hypotheses[0]);
  const counter = handoff.evidence[1];
  assert.equal(counter.quote, finding.signal_quote_exact);
  assert(containsQuote(counter.sourceText, counter.quote));
});
