import type {
  Evidence,
  Forecast,
  Hypothesis,
  Outcome,
  RunInput,
} from '@org/contracts';

// Synthetic report records for mock runs. Every buyer, notice and URL here is
// invented (example.org) and the report is flagged `synthetic`, so none of it
// can pass for real proof. Dates are placed relative to the run's a and C so
// the verdicts stay consistent with whatever dates the user picked.

export interface MockRecords {
  hypotheses: Hypothesis[];
  evidence: Evidence[];
  forecasts: Forecast[];
  outcomes: Outcome[];
}

const DAY = 86_400_000;

function addDays(date: string, days: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY)
    .toISOString()
    .slice(0, 10);
}

function daysBetween(from: string, to: string): number {
  return Math.round(
    (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY,
  );
}

const url = (path: string) => `https://example.org/synthetic/${path}`;

export function buildMockRecords(
  input: RunInput,
  createdAt: number,
): MockRecords {
  const a = input.asOf;
  const c = input.evaluationThrough;
  const span = Math.max(10, daysBetween(a, c));
  // A day between a and C, as a share of the span (never on a itself).
  const at = (share: number) =>
    addDays(a, Math.max(1, Math.round(span * share)));
  const retrievedAt = new Date(createdAt).toISOString().slice(0, 10);
  const cpv = input.cpvPrefixes[0] ?? null;
  const scopeOf = (what: string) => (cpv ? `${what} (CPV ${cpv})` : what);
  const frozenAt = `${retrievedAt}T00:00:00Z`;

  return input.route === 'A'
    ? routeA({ input, a, c, at, retrievedAt, cpv, scopeOf, frozenAt })
    : routeB({ input, a, c, at, retrievedAt, cpv, scopeOf, frozenAt });
}

interface Ctx {
  input: RunInput;
  a: string;
  c: string;
  at: (share: number) => string;
  retrievedAt: string;
  cpv: string | null;
  scopeOf: (what: string) => string;
  frozenAt: string;
}

function routeA({ a, c, at, retrievedAt, cpv, scopeOf, frozenAt }: Ctx) {
  const north = 'Synthetic Hospital District North';
  const south = 'Synthetic Hospital District South';
  const east = 'Synthetic Wellbeing County East';

  const hypotheses: Hypothesis[] = [
    {
      id: 'H-1',
      route: 'A',
      buyer: north,
      scope: scopeOf('Operating room equipment framework'),
      cpv,
      mechanism:
        'The current framework ends, so the buyer has to run a new call before the end date.',
      expectedSource: 'Award notice with the framework end date',
      disproof: 'A modification notice that extends the framework.',
      searchDecision: 'not_needed',
      searchReason: null,
      prompt: null,
      externalRunId: null,
    },
    {
      id: 'H-2',
      route: 'A',
      buyer: south,
      scope: scopeOf('Sterilisation equipment'),
      cpv,
      mechanism:
        'A prior information notice announces the purchase; the call usually follows within weeks.',
      expectedSource: 'Prior information notice',
      disproof: 'The notice is withdrawn or names a different package.',
      searchDecision: 'not_needed',
      searchReason: null,
      prompt: null,
      externalRunId: null,
    },
    {
      id: 'H-3',
      route: 'A',
      buyer: east,
      scope: scopeOf('Surgical consumables'),
      cpv,
      mechanism:
        'The buyer has bought the same package every autumn for three years.',
      expectedSource: 'Earlier calls for competition by the same buyer',
      disproof: 'A multi-year contract signed in the last cycle.',
      searchDecision: 'not_needed',
      searchReason: null,
      prompt: null,
      externalRunId: null,
    },
  ];

  const x1 = addDays(a, -180);
  const x2 = addDays(a, -60);
  const x3 = addDays(a, -30);
  const evidence: Evidence[] = [
    {
      id: 'E-1',
      hypothesisId: 'H-1',
      kind: 'field',
      text: `contract_end = ${addDays(c, 60)}`,
      locator: 'Award notice · lot 1 · contract end date',
      sourceTitle: 'Award notice SYN-0001 (synthetic)',
      url: url('notice/SYN-0001'),
      noticeId: 'SYN-0001',
      lotId: 'LOT-1',
      publishedAt: x1,
      retrievedAt,
      facts: [`The framework for lot 1 ends on ${addDays(c, 60)}.`],
      inferences: ['A successor call is expected before the end date.'],
      review: {
        verdict: 'supported',
        reason:
          'The end date is a structured field of the award notice, which was public before a.',
        citedEvidenceIds: ['E-1'],
      },
    },
    {
      id: 'E-2',
      hypothesisId: 'H-2',
      kind: 'quote',
      text: 'The contracting authority intends to procure sterilisation equipment for its central sterile services department in the second half of the year.',
      locator: 'Prior information notice · section II.2.4 (description)',
      sourceTitle: 'Prior information notice SYN-0002 (synthetic)',
      url: url('notice/SYN-0002'),
      noticeId: 'SYN-0002',
      lotId: null,
      publishedAt: x2,
      retrievedAt,
      facts: [
        'The buyer announced a sterilisation equipment purchase for the second half of the year.',
      ],
      inferences: ['A call for competition follows within a few months.'],
      review: {
        verdict: 'supported',
        reason:
          'The quote is found verbatim in the notice, and the notice date is before a.',
        citedEvidenceIds: ['E-2'],
      },
    },
    {
      id: 'E-3',
      hypothesisId: 'H-3',
      kind: 'field',
      text: 'calls for competition: 3 (one each autumn, last three years)',
      locator: 'Dataset · notices by this buyer and CPV group',
      sourceTitle: 'Call history of the buyer (synthetic)',
      url: null,
      noticeId: 'SYN-0003',
      lotId: null,
      publishedAt: x3,
      retrievedAt,
      facts: ['Three calls for the same package, one every autumn.'],
      inferences: ['The next call is due this autumn.'],
      review: {
        verdict: 'supported',
        reason:
          'All three calls are public notices dated before a; none is a multi-year contract.',
        citedEvidenceIds: ['E-3'],
      },
    },
    {
      id: 'E-4',
      hypothesisId: 'H-1',
      kind: 'quote',
      text: 'The framework agreement is extended by 24 months under the original option clause.',
      locator: 'Modification notice · section VII.2.1',
      sourceTitle: 'Modification notice SYN-0004 (synthetic)',
      url: url('notice/SYN-0004'),
      noticeId: 'SYN-0004',
      lotId: 'LOT-2',
      publishedAt: addDays(a, -20),
      retrievedAt,
      facts: ['Lot 2 of the framework was extended by 24 months.'],
      inferences: [],
      review: {
        verdict: 'contradicted',
        reason:
          'The extension covers lot 2 only, so it does not delay the lot 1 re-tender; kept as counter-evidence.',
        citedEvidenceIds: ['E-1', 'E-4'],
      },
    },
    {
      id: 'E-5',
      hypothesisId: 'H-3',
      kind: 'quote',
      text: 'New imaging equipment is planned for next year.',
      locator: 'Board meeting page · item 7',
      sourceTitle: 'Board meeting summary (synthetic)',
      url: url('board/meeting-7'),
      noticeId: null,
      lotId: null,
      publishedAt: null,
      retrievedAt,
      facts: ['A board page mentions imaging equipment for next year.'],
      inferences: ['Possibly a new purchase, outside the consumables scope.'],
      review: {
        verdict: 'needs_review',
        reason:
          'The page shows no publication date, only our retrieval date, and the scope differs.',
        citedEvidenceIds: ['E-5'],
      },
    },
  ];

  const f1: Forecast = {
    id: 'F-1',
    hypothesisId: 'H-1',
    evidenceIds: ['E-1'],
    buyer: north,
    scope: hypotheses[0].scope,
    cpv,
    site: null,
    asOf: a,
    anchor: { label: 'Framework end date', date: addDays(c, 60) },
    from: at(0.2),
    to: at(0.6),
    method: 'Calibrated lag v1',
    methodDetail:
      'Anchor (contract end) + P25–P75 of tender date − contract end, from 14 earlier re-tenders completed before a.',
    heuristic: false,
    assumptions: ['The buyer re-tenders instead of extending lot 1.'],
    frozenAt,
  };
  const f2: Forecast = {
    id: 'F-2',
    hypothesisId: 'H-2',
    evidenceIds: ['E-2'],
    buyer: south,
    scope: hypotheses[1].scope,
    cpv,
    site: null,
    asOf: a,
    anchor: { label: 'Prior information notice', date: x2 },
    from: at(0.1),
    to: at(0.3),
    method: 'Declared rule: PIN → call',
    methodDetail:
      'Declared before the run: the call follows the prior information notice; window set from the rule, not fitted.',
    heuristic: false,
    assumptions: ['The package stays as announced.'],
    frozenAt,
  };
  const f3: Forecast = {
    id: 'F-3',
    hypothesisId: 'H-3',
    evidenceIds: ['E-3'],
    buyer: east,
    scope: hypotheses[2].scope,
    cpv,
    site: null,
    asOf: a,
    anchor: { label: 'Last autumn call', date: x3 },
    from: at(0.7),
    to: addDays(c, 30),
    method: 'Recurring purchase v1',
    methodDetail:
      'Same calendar window as the last three calls, widened by the spread between them.',
    heuristic: false,
    assumptions: ['No multi-year contract replaced the yearly calls.'],
    frozenAt,
  };

  const y1 = at(0.4);
  const y2 = at(0.5);
  const outcomes: Outcome[] = [
    {
      forecastId: 'F-1',
      verdict: 'hit',
      noticeId: 'SYN-0101',
      url: url('notice/SYN-0101'),
      publishedAt: y1,
      leadFromSignalDays: daysBetween(x1, y1),
      leadFromForecastDays: daysBetween(a, y1),
      timing: null,
      matchReason:
        'Same buyer, same lot scope; the first call for competition after a.',
      coverage: `Dataset and TED checked through ${c}.`,
    },
    {
      forecastId: 'F-2',
      verdict: 'timing_miss',
      noticeId: 'SYN-0102',
      url: url('notice/SYN-0102'),
      publishedAt: y2,
      leadFromSignalDays: daysBetween(x2, y2),
      leadFromForecastDays: daysBetween(a, y2),
      timing: 'late',
      matchReason: 'Same buyer and package, but the call came after U.',
      coverage: `Dataset and TED checked through ${c}.`,
    },
    {
      forecastId: 'F-3',
      verdict: 'unresolved',
      noticeId: null,
      url: null,
      publishedAt: null,
      leadFromSignalDays: null,
      leadFromForecastDays: null,
      timing: null,
      matchReason: 'No matching call yet.',
      coverage: `The window runs past the cutoff ${c}, so it is still open.`,
    },
  ];

  return { hypotheses, evidence, forecasts: [f1, f2, f3], outcomes };
}

function routeB({ input, a, c, at, retrievedAt, cpv, scopeOf, frozenAt }: Ctx) {
  const product = input.catalog[0] ?? 'the main product';
  const county = 'Synthetic Wellbeing County West';
  const district = 'Synthetic Hospital District Central';

  const hypotheses: Hypothesis[] = [
    {
      id: 'H-1',
      route: 'B',
      buyer: county,
      scope: scopeOf(`${product} for a new surgical wing`),
      cpv,
      mechanism:
        'A board decision to build a surgical wing leads to an equipment call before it opens.',
      expectedSource: 'Board minutes and building plans',
      disproof: 'Equipment is moved from the old wing instead of bought.',
      searchDecision: 'searched',
      searchReason:
        'Fits the product, names a buyer type and a public source, not searched before.',
      prompt: null,
      externalRunId: null,
    },
    {
      id: 'H-2',
      route: 'B',
      buyer: district,
      scope: scopeOf(`${product} in an EU-funded modernisation project`),
      cpv,
      mechanism:
        'An EU-funded modernisation project budgets equipment that has to be tendered.',
      expectedSource: 'Funding decision and project page',
      disproof: 'The project budget has no equipment line.',
      searchDecision: 'searched',
      searchReason:
        'Specific and publicly testable through the funding database.',
      prompt: null,
      externalRunId: null,
    },
    {
      id: 'H-3',
      route: 'B',
      buyer: 'Any hospital',
      scope: scopeOf(product),
      cpv,
      mechanism: 'Hospitals replace equipment when it gets old.',
      expectedSource: 'Unclear',
      disproof: '—',
      searchDecision: 'skipped',
      searchReason:
        'Too generic: no buyer, event or source that could disprove it.',
      prompt: null,
      externalRunId: null,
    },
    {
      id: 'H-4',
      route: 'B',
      buyer: 'Municipal care homes',
      scope: 'Cleaning services',
      cpv: null,
      mechanism: 'New care homes need cleaning contracts.',
      expectedSource: 'Municipal plans',
      disproof: 'Cleaning done in-house.',
      searchDecision: 'skipped',
      searchReason: 'Does not fit the supplier’s products.',
      prompt: null,
      externalRunId: null,
    },
    {
      id: 'H-5',
      route: 'B',
      buyer: county,
      scope: scopeOf(`${product} for the surgical wing`),
      cpv,
      mechanism: 'Same as H-1, phrased through the building permit.',
      expectedSource: 'Building permit register',
      disproof: '—',
      searchDecision: 'skipped',
      searchReason: 'Duplicate of H-1.',
      prompt: null,
      externalRunId: null,
    },
  ];

  const x1 = addDays(a, -50);
  const evidence: Evidence[] = [
    {
      id: 'E-1',
      hypothesisId: 'H-1',
      kind: 'quote',
      text: 'The board approves the construction of the new surgical wing; the premises will be equipped and taken into use in the following year.',
      locator: 'Board minutes · § 112',
      sourceTitle: 'Board minutes, county board (synthetic)',
      url: url('minutes/board-112'),
      noticeId: null,
      lotId: null,
      publishedAt: x1,
      retrievedAt,
      facts: [
        'The board approved a new surgical wing.',
        'The wing is to be equipped the following year.',
      ],
      inferences: [`An equipment call that includes ${product} is likely.`],
      review: {
        verdict: 'supported',
        reason:
          'The quote is in the minutes; the minutes page carries a publication date before a.',
        citedEvidenceIds: ['E-1'],
      },
    },
    {
      id: 'E-2',
      hypothesisId: 'H-2',
      kind: 'quote',
      text: 'The project modernises the operating theatres, including their equipment.',
      locator: 'Funding database · project summary',
      sourceTitle: 'EU funding project summary (synthetic)',
      url: url('funding/project-77'),
      noticeId: null,
      lotId: null,
      publishedAt: addDays(a, -90),
      retrievedAt,
      facts: ['The funded project includes operating theatre equipment.'],
      inferences: ['Equipment is bought within the project period.'],
      review: {
        verdict: 'supported',
        reason:
          'The summary is dated before a, but it gives no timing anchor, so no window can be justified.',
        citedEvidenceIds: ['E-2'],
      },
    },
    {
      id: 'E-3',
      hypothesisId: 'H-1',
      kind: 'quote',
      text: 'Equipment for the new wing is being planned.',
      locator: 'News snippet in the search export',
      sourceTitle: 'Search result snippet (synthetic)',
      url: url('news/snippet'),
      noticeId: null,
      lotId: null,
      publishedAt: null,
      retrievedAt,
      facts: ['A snippet mentions planning equipment for the wing.'],
      inferences: [],
      review: {
        verdict: 'needs_review',
        reason:
          'Only a search snippet with no publication date: it cannot date the evidence on its own.',
        citedEvidenceIds: ['E-3'],
      },
    },
  ];

  const forecasts: Forecast[] = [
    {
      id: 'F-1',
      hypothesisId: 'H-1',
      evidenceIds: ['E-1'],
      buyer: county,
      scope: hypotheses[0].scope,
      cpv,
      site: null,
      asOf: a,
      anchor: { label: 'Board decision', date: x1 },
      from: at(0.6),
      to: addDays(c, 60),
      method: 'Forecast Agent (heuristic)',
      methodDetail:
        'Too few completed cases to fit a lag; the agent proposed the window from the stated opening year.',
      heuristic: true,
      assumptions: [
        'The wing opens on schedule.',
        'Equipment is bought, not moved.',
      ],
      frozenAt,
    },
  ];

  const outcomes: Outcome[] = [
    {
      forecastId: 'F-1',
      verdict: 'unresolved',
      noticeId: null,
      url: null,
      publishedAt: null,
      leadFromSignalDays: null,
      leadFromForecastDays: null,
      timing: null,
      matchReason: 'No matching call yet.',
      coverage: `The window runs past the cutoff ${c}, so it is still open.`,
    },
  ];

  return { hypotheses, evidence, forecasts, outcomes };
}
