import assert from 'node:assert/strict';
import test from 'node:test';
import {
  agentInputSchema,
  candidateKey,
  evidenceSchema,
} from '../src/agents/contracts.js';
import { generatePlan } from '../src/agents/generator.js';
import type { RunAgent } from '../src/agents/structured.js';
import { reviewAndForecast } from '../src/agents/workflow.js';

const input = agentInputSchema.parse({
  route: 'B',
  asOf: '2026-03-15',
  countries: ['FI'],
  products: [{ id: 'lifts', name: 'Passenger lifts', cpvs: ['424'] }],
});
const idea = {
  productId: 'lifts',
  country: 'FI',
  cpv: '42416100',
  buyerType: 'Municipality',
  purchaseScope: 'Separate lift installation for the civic building',
  pattern: 'external_event',
  mechanism: 'The accessibility works require a lift',
  falsifier: 'The existing construction contract already includes the lift.',
  evidenceIds: [],
  publicSearch: {
    publisher: 'Municipal property department',
    documentOrEvent: 'Accessibility plan',
    observableCheck: 'A separate lift installation is listed',
    queries: ['municipal accessibility plan separate lift installation'],
  },
};
const evidence = evidenceSchema.parse({
  id: 's1',
  kind: 'page',
  url: 'https://example.invalid/accessibility',
  locator: 'Item 4',
  publicationDate: '2026-03-01',
  publicationQuote: 'Published 2026-03-01',
  quote: 'A separate lift installation is planned.',
  sourceText:
    'Published 2026-03-01\nA separate lift installation is planned.\nSite opens on 2026-10-01.',
  timingAnchor: { date: '2026-10-01', quote: 'Site opens on 2026-10-01.' },
  buyer: 'Example Municipality',
  country: 'FI',
  cpvs: ['42416100'],
});
const approve = (key: string, timingAnchorSupported = true) => ({
  key,
  verdict: 'supported',
  reason: 'The published decision supports a separate purchase.',
  timingAnchorSupported,
});

test('B emits a prompt once and rejects duplicate and out-of-catalog handoffs', async () => {
  const plan = await generatePlan(input, [], async () => ({
    ideas: [idea, idea, { ...idea, productId: 'outside-catalog' }],
  }));
  assert.deepEqual(
    plan.hypotheses.map((item) => item.search.status),
    ['ready', 'skipped', 'skipped'],
  );
  assert.match(plan.hypotheses[0].search.prompt ?? '', /as of 2026-03-15/);
  await assert.rejects(
    reviewAndForecast(
      plan,
      [{ hypothesisId: 'h2', toolRunId: 'tool-1', evidence: [evidence] }],
      [],
      async () => assert.fail('Unexpected agent call'),
    ),
    /unapproved search handoff/,
  );
});

test('B reviews evidence independently, blocks invalid claims, and estimates only an approved timing anchor', async () => {
  const plan = await generatePlan(input, [], async () => ({ ideas: [idea] }));
  const calls: string[] = [];
  const run: RunAgent = async (role, _system, payload) => {
    calls.push(role);
    assert.doesNotMatch(JSON.stringify(payload), /tenderDate|actualOutcome/);
    if (role === 'reviewer')
      return { reviews: [approve(candidateKey('h1', 's1'))] };
    return {
      estimates: [
        {
          key: candidateKey('h1', 's1'),
          window: { from: '2026-04-01', to: '2026-06-30' },
          reason: 'Allow installation time before opening.',
        },
      ],
    };
  };
  const result = await reviewAndForecast(
    plan,
    [
      {
        hypothesisId: 'h1',
        toolRunId: 'tool-1',
        evidence: [
          evidence,
          { ...evidence, id: 'future', publicationDate: '2026-04-01' },
          {
            ...evidence,
            id: 'invented',
            quote: 'This quote was never published.',
          },
          { ...evidence, id: 'snippet', kind: 'snippet' },
        ],
      },
    ],
    [],
    run,
  );
  assert.deepEqual(calls, ['reviewer', 'forecast']);
  assert.equal(
    result.reviews.filter((review) => review.verdict === 'needs_review').length,
    3,
  );
  assert.equal(result.forecasts.length, 1);
  assert.equal(result.forecasts[0].method, 'heuristic');
  assert.equal(result.forecasts[0].from, '2026-04-01');
});

test('A hides future history and uses earlier calibration without calling the Forecast Agent', async () => {
  const history = [
    { ...evidence, kind: 'notice' as const },
    {
      ...evidence,
      id: 'future',
      kind: 'notice' as const,
      publicationDate: '2026-03-16',
    },
  ];
  const plan = await generatePlan(
    { ...input, route: 'A' },
    history,
    async (_role, _system, context) => {
      assert.doesNotMatch(JSON.stringify(context), /future/);
      return {
        ideas: [
          {
            ...idea,
            pattern: 'planning',
            evidenceIds: ['s1'],
            publicSearch: null,
          },
        ],
      };
    },
  );
  const result = await reviewAndForecast(
    plan,
    [],
    [
      {
        pattern: 'planning',
        country: 'FI',
        cpv: '424',
        through: '2026-03-01',
        version: 'test-v1',
        anchorType: 'signal_date',
        offsets: [30, 40, 50, 60, 70],
      },
    ],
    async (role) => {
      assert.equal(role, 'reviewer');
      return { reviews: [approve(candidateKey('h1', 's1'), false)] };
    },
  );
  assert.equal(result.forecasts[0].calibrationVersion, 'test-v1');
  assert.deepEqual(
    [result.forecasts[0].from, result.forecasts[0].to],
    ['2026-04-10', '2026-04-30'],
  );
});

test('Without approved timing evidence, a supported signal stays unforecasted', async () => {
  const plan = await generatePlan(input, [], async () => ({ ideas: [idea] }));
  const result = await reviewAndForecast(
    plan,
    [
      {
        hypothesisId: 'h1',
        toolRunId: 'tool-1',
        evidence: [evidence],
      },
    ],
    [],
    async (role) => {
      assert.equal(role, 'reviewer');
      return { reviews: [approve(candidateKey('h1', 's1'), false)] };
    },
  );
  assert.equal(result.forecasts.length, 0);
  assert.match(
    result.abstentions[0].reason,
    /calibration or documented timing anchor/,
  );
});

test('B keeps the same search phrase for different countries while deduplicating within a country', async () => {
  const plan = await generatePlan(
    { ...input, countries: ['FI', 'SE'] },
    [],
    async () => ({ ideas: [idea, { ...idea, country: 'SE' }, idea] }),
  );
  assert.deepEqual(
    plan.hypotheses.map(({ search }) => search.status),
    ['ready', 'ready', 'skipped'],
  );
});

test('B drops tender-portal and broken queries and skips an idea with none left', async () => {
  const withQueries = (queries: string[]) => ({
    ...idea,
    mechanism: `${idea.mechanism} ${queries.length}`,
    publicSearch: { ...idea.publicSearch, queries },
  });
  const plan = await generatePlan(input, [], async () => ({
    ideas: [
      withQueries([
        'site:hankintailmoitukset.fi hissi',
        'kunta esteettömyyssuunnitelma hissi',
        'site:*.fi hissi; hissin asennus',
      ]),
      withQueries([
        'site:ted.europa.eu lift',
        'lift OR elevator tender',
        'site:doffin.no heis',
      ]),
    ],
  }));
  const [kept, skipped] = plan.hypotheses;
  assert.equal(kept.search.status, 'ready');
  assert.deepEqual(kept.publicSearch?.queries, [
    'kunta esteettömyyssuunnitelma hissi',
  ]);
  assert.match(kept.search.reason, /tender_portal, unsupported_syntax/);
  assert.match(kept.search.prompt ?? '', /kunta esteettömyyssuunnitelma hissi/);
  assert.doesNotMatch(kept.search.prompt ?? '', /hankintailmoitukset/);
  assert.equal(skipped.search.status, 'skipped');
  assert.match(skipped.search.reason, /No usable query/);
});

test('A reports no hypotheses without dated history and does not call a model', async () => {
  const plan = await generatePlan(
    { ...input, route: 'A' },
    [{ ...evidence, kind: 'notice', publicationDate: '2026-03-16' }],
    async () => assert.fail('A model should not run without eligible history'),
  );
  assert.deepEqual(plan.hypotheses, []);
  assert.deepEqual(plan.history, []);
});
