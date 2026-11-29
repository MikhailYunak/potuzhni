import type { Forecast, Signal, Validation, Verdict } from '@org/contracts';
import { generateText, Output } from 'ai';
import { z } from 'zod';
import { costOf, getModel } from '../ai/model.js';
import type { TenderNotice } from '../dataset/tenders-after.js';
import { daysBetween, now } from './util.js';

// 4 · Validation: find the real tender Y (published after C) that matches a
// frozen forecast Y′ by buyer, project and CPV, and measure the error. Code
// shortlists notices by word overlap; a judge model picks the same project.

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
  size = 8,
): TenderNotice[] {
  const buyer = stems(
    `${forecast.buyer} ${signal?.company ?? ''} ${signal?.place ?? ''}`,
  );
  const subject = stems(`${forecast.tender} ${signal?.title ?? ''}`);
  const divisions = new Set(forecast.cpv.map((c) => c.slice(0, 2)));
  const groups = new Set(forecast.cpv.map((c) => c.slice(0, 3)));
  return notices
    .map((n) => {
      const cpvScore = n.cpv.some((c) => groups.has(c.slice(0, 3)))
        ? 2
        : n.cpv.some((c) => divisions.has(c.slice(0, 2)))
          ? 1
          : 0;
      const score =
        3 * overlap(buyer, stems(n.buyer)) +
        overlap(subject, stems(`${n.title} ${n.description}`)) +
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
  reason: z.string().describe('One sentence.'),
});

function verdictFor(forecast: Forecast, date: string): Verdict {
  if (date < forecast.from) return 'early';
  if (date > forecast.to) return 'late';
  return 'hit';
}

export async function validateForecast(
  forecast: Forecast,
  signal: Signal | undefined,
  notices: TenderNotice[],
): Promise<{ validation: Validation; costUsd: number }> {
  const candidates = shortlist(forecast, signal, notices);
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
      validation: empty('No tender after C shares the buyer or subject.'),
      costUsd: 0,
    };
  }

  const result = await generateText({
    model: getModel('validator'),
    instructions:
      'You check a tender forecast against real tender notices. Pick the notice that is the predicted purchase: the same buyer (or its unit/company) and the same project or need. A similar subject from a different buyer is not a match. If none matches, answer "".',
    prompt: [
      `Forecast: ${forecast.buyer} will tender "${forecast.tender}" (CPV ${forecast.cpv.join(', ')}) around ${forecast.date} (interval ${forecast.from} … ${forecast.to}).`,
      signal
        ? `Because of: ${signal.title} (${signal.company}, ${signal.place}, ${signal.date})`
        : '',
      '',
      'Notices:',
      ...candidates.map(
        (n) =>
          `- id=${n.id} | ${n.date} | buyer: ${n.buyer} | ${n.title} | CPV ${n.cpv.slice(0, 4).join(', ')} | ${n.description.slice(0, 200)}`,
      ),
    ].join('\n'),
    output: Output.object({ schema: JudgeSchema }),
    maxOutputTokens: 600,
  });

  const match = candidates.find((n) => n.id === result.output.noticeId.trim());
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
