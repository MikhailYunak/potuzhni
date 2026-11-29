import type { Forecast, Signal, Validation, Verdict } from '@org/contracts';
import { generateText, Output } from 'ai';
import { z } from 'zod';
import { costOf, getModel } from '../ai/model.js';
import type { TenderNotice } from '../dataset/tenders-after.js';
import { searchTedTenders, tedCovers } from '../search/ted.js';
import { daysBetween, errorText, now } from './util.js';

// 4 · Validation: find the real tender Y (published after C) that matches a
// frozen forecast Y′ by buyer, project and CPV, and measure the error. The
// candidates are the dataset's calls after C plus a TED search by the frozen
// buyer and keywords; code shortlists them by word overlap and a judge model
// picks the same project.

const STOP = new Set([
  'the',
  'and',
  'for',
  'of',
  'in',
  'to',
  'with',
  'oy',
  'oyj',
  'ab',
  'ltd',
  'gmbh',
  'city',
  'town',
  'municipality',
  'new',
  'public',
  'services',
  'service',
  'project',
  'construction',
  'procurement',
  'tender',
  'suomi',
  'finland',
  'hankinta',
  'kunta',
  'kaupunki',
  'kaupungin',
  'kunnan',
]);

/** Lower-case word stems of at least 4 letters, for loose Finnish matching. */
function stems(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .split(/[^\p{L}\p{N}]+/u)
      .filter((w) => w.length >= 4 && !STOP.has(w))
      .map((w) => w.slice(0, 6)),
  );
}

const overlap = (a: Set<string>, b: Set<string>) => {
  let n = 0;
  for (const w of a) if (b.has(w)) n += 1;
  return n;
};

function shortlist(
  forecast: Forecast,
  signal: Signal | undefined,
  notices: TenderNotice[],
  size = 10,
): TenderNotice[] {
  const buyer = stems(
    `${forecast.buyer} ${signal?.company ?? ''} ${signal?.place ?? ''}`,
  );
  const subject = stems(`${forecast.tender} ${signal?.title ?? ''}`);
  const keywords = stems(forecast.keywords.join(' '));
  const divisions = new Set(forecast.cpv.map((c) => c.slice(0, 2)));
  const groups = new Set(forecast.cpv.map((c) => c.slice(0, 3)));
  return notices
    .map((n) => {
      const cpvScore = n.cpv.some((c) => groups.has(c.slice(0, 3)))
        ? 2
        : n.cpv.some((c) => divisions.has(c.slice(0, 2)))
          ? 1
          : 0;
      const body = stems(`${n.title} ${n.description}`);
      const score =
        3 * overlap(buyer, stems(n.buyer)) +
        overlap(subject, body) +
        3 * overlap(keywords, body) +
        cpvScore;
      return { n, score, buyerHit: overlap(buyer, stems(n.buyer)) > 0 };
    })
    .filter((s) => s.buyerHit || s.score >= 3)
    .sort((a, b) => b.score - a.score)
    .slice(0, size)
    .map((s) => s.n);
}

const JudgeSchema = z.object({
  noticeId: z
    .string()
    .describe(
      'The id of the notice that is the predicted tender, or "" if none is.',
    ),
  sameBuyer: z
    .boolean()
    .describe(
      'True only if that notice is published by the forecast buyer or its own unit or company.',
    ),
  sameProject: z
    .boolean()
    .describe(
      'True only if that notice buys for the same project or site as the forecast.',
    ),
  reason: z.string().describe('One sentence.'),
});

function verdictFor(forecast: Forecast, date: string): Verdict {
  if (date < forecast.from) return 'early';
  if (date > forecast.to) return 'late';
  return 'hit';
}

/** "ted:FI:347638-2026" and "ted:347638-2026" are the same TED notice. */
const noticeKey = (n: TenderNotice) => {
  const ted = /^ted:(?:[A-Z]{2}:)?(\d+-\d{4})$/.exec(n.id);
  return ted ? `ted:${ted[1]}` : n.id;
};

export interface ValidationScope {
  countries: string[];
  /** C */
  from: string;
}

export async function validateForecast(
  forecast: Forecast,
  signal: Signal | undefined,
  datasetNotices: TenderNotice[],
  scope: ValidationScope,
): Promise<{ validation: Validation; costUsd: number }> {
  if (forecast.to < scope.from) {
    return {
      validation: {
        forecastId: forecast.id,
        verdict: 'before_c',
        notice: null,
        errorDays: null,
        reason: `The forecast interval ended on ${forecast.to}, before C (${scope.from}): the tender would already have been public at C, so it is not a forecast.`,
        ts: now(),
      },
      costUsd: 0,
    };
  }
  const today = new Date().toISOString().slice(0, 10);
  if (forecast.from > today) {
    return {
      validation: {
        forecastId: forecast.id,
        verdict: 'not_due',
        notice: null,
        errorDays: null,
        reason: `The forecast interval starts on ${forecast.from}, after today (${today}): it cannot be checked yet.`,
        ts: now(),
      },
      costUsd: 0,
    };
  }
  // A project outside TED's countries cannot be checked.
  const country = forecast.place?.country ?? null;
  if (country && !tedCovers(country)) {
    return {
      validation: {
        forecastId: forecast.id,
        verdict: 'no_coverage',
        notice: null,
        errorDays: null,
        reason: `The project is in ${country}; the tender sources (TED and the dataset) cover only EU/EEA countries, Switzerland and the UK.`,
        ts: now(),
      },
      costUsd: 0,
    };
  }
  const countries = scope.countries.length
    ? scope.countries
    : country
      ? [country]
      : [];
  let tedNote = '';
  const ted = await searchTedTenders({
    countries,
    from: scope.from,
    buyer: forecast.buyer,
    keywords: forecast.keywords,
    cpv: forecast.cpv,
  }).catch((error) => {
    tedNote = ` (TED unavailable: ${errorText(error)})`;
    return [];
  });
  const byKey = new Map<string, TenderNotice>();
  for (const n of [...ted, ...datasetNotices]) {
    if (!byKey.has(noticeKey(n))) byKey.set(noticeKey(n), n);
  }
  // A forecast made from a prior information notice predicts the call that
  // follows it: another prior notice does not count as its tender (Y).
  const fromPlan = signal?.hypothesisId === 'src-plan';
  const pool = [...byKey.values()].filter(
    (n) => !fromPlan || n.kind === 'competition',
  );
  const candidates = shortlist(forecast, signal, pool);
  const empty = (reason: string): Validation => ({
    forecastId: forecast.id,
    verdict: 'no_match',
    notice: null,
    errorDays: null,
    reason,
    ts: now(),
  });
  if (!candidates.length) {
    return {
      validation: empty(
        `No tender after C shares the buyer or subject (dataset + ${ted.length} from TED).${tedNote}`,
      ),
      costUsd: 0,
    };
  }

  const result = await generateText({
    model: getModel('validator'),
    instructions:
      'You check a tender forecast against real tender notices. Pick the notice that is the predicted purchase: the same buyer (or its unit/company) and the same project or need. A prior information notice (PIN) announcing that tender counts. If several notices belong to the same project, pick the earliest one: Y is the first public notice. A similar subject from a different buyer, or a design/consultancy purchase when construction was forecast, is not a match. If none matches, answer "".',
    prompt: [
      `Forecast: ${forecast.buyer} will tender "${forecast.tender}" (CPV ${forecast.cpv.join(', ')}) around ${forecast.date} (interval ${forecast.from} … ${forecast.to}).`,
      signal
        ? `Because of: ${signal.title} (${signal.company}, ${signal.place}, ${signal.date})`
        : '',
      '',
      'Notices:',
      ...candidates.map(
        (n) =>
          `- id=${n.id} | ${n.kind === 'prior_info' ? 'PIN' : 'call'} | ${n.date} | buyer: ${n.buyer} | ${n.title} | CPV ${n.cpv.slice(0, 4).join(', ')} | ${n.description.slice(0, 200)}`,
      ),
    ].join('\n'),
    output: Output.object({ schema: JudgeSchema }),
    maxOutputTokens: 1500,
  });

  // Code, not the judge's wording, decides: a match needs both answers yes.
  const { sameBuyer, sameProject } = result.output;
  const match =
    sameBuyer && sameProject
      ? candidates.find((n) => n.id === result.output.noticeId.trim())
      : undefined;
  if (!match) {
    return {
      validation: empty(result.output.reason),
      costUsd: costOf(result),
    };
  }
  const { description: _description, ...notice } = match;
  return {
    validation: {
      forecastId: forecast.id,
      verdict: verdictFor(forecast, match.date),
      notice,
      errorDays: daysBetween(forecast.date, match.date),
      reason: result.output.reason,
      ts: now(),
    },
    costUsd: costOf(result),
  };
}
