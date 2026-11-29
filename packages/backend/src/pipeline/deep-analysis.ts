import type { DeepAnalysis, DeepAnalysisRequest } from '@org/contracts';
import { generateText, Output } from 'ai';
import { z } from 'zod';
import { getModel } from '../ai/model.js';
import { config } from '../config/config.js';
import { cached } from '../search/cache.js';
import { loadReport } from './store.js';
import { now } from './util.js';

// Deep analysis on demand: a stronger model reads one forecast's chain (the
// records the run saved) together with the supplier's own description, and
// judges fit, risks and next steps. It is given everything it may use and
// searches nothing.

const AnswerSchema = z.object({
  fit: z
    .enum(['strong', 'possible', 'weak'])
    .describe('How well the expected tender fits this business.'),
  summary: z.string().describe('Two or three sentences for the supplier.'),
  reasons: z
    .array(z.string())
    .describe('2–4 reasons for the fit, citing the data.'),
  risks: z.array(z.string()).describe('2–4 risks or unknowns.'),
  actions: z
    .array(
      z.object({
        action: z.string(),
        by: z
          .string()
          .describe('YYYY-MM-DD by when, from the forecast dates; "" if none.'),
      }),
    )
    .describe('2–5 concrete next steps, in order.'),
  questions: z
    .array(z.string())
    .describe('1–3 things to find out before bidding.'),
});

export class NotFoundError extends Error {}

export async function deepAnalysis(
  request: DeepAnalysisRequest,
): Promise<DeepAnalysis> {
  const report = await loadReport(request.runId).catch(() => null);
  const forecast = report?.forecasts.find((f) => f.id === request.forecastId);
  if (!report || !forecast) throw new NotFoundError('No such run or forecast');
  const hypothesis = report.hypotheses.find(
    (h) => h.id === forecast.hypothesisId,
  );
  const signal = report.research
    .flatMap((r) => r.signals)
    .find((s) => s.id === forecast.signalId);
  const validation = report.validations.find(
    (v) => v.forecastId === forecast.id,
  );
  const place = report.places.find((p) => p.forecastId === forecast.id);

  const data = {
    asOfDate: report.input.asOf,
    sphere: report.input.cpvPrefix,
    hypothesis: hypothesis && {
      event: hypothesis.event,
      chain: hypothesis.chain,
    },
    signal: signal && {
      date: signal.date,
      title: signal.title,
      organisation: signal.company,
      place: signal.place,
      quote: signal.quote,
      source: signal.url,
    },
    forecast: {
      buyer: forecast.buyer,
      tender: forecast.tender,
      cpv: forecast.cpv,
      date: forecast.date,
      window: [forecast.from, forecast.to],
      howComputed: forecast.why,
      confidence: forecast.confidence,
    },
    place: place?.label,
    actualTender: validation?.notice
      ? {
          verdict: validation.verdict,
          date: validation.notice.date,
          title: validation.notice.title,
          buyer: validation.notice.buyer,
          url: validation.notice.url,
        }
      : validation
        ? { verdict: validation.verdict }
        : null,
  };

  const model = config.models.deep;
  const { value } = await cached(
    `${config.paths.dataDir}/cache/analysis`,
    JSON.stringify({ model, request }),
    async () => {
      const result = await generateText({
        model: getModel('deep'),
        instructions:
          'You advise a supplier on one expected public tender. Use only the data and the business description given; do not invent facts, buyers, dates or amounts. When something is unknown, say so. Be concrete and brief.',
        prompt: [
          'Business:',
          request.profile,
          '',
          'Forecast data (JSON):',
          JSON.stringify(data, null, 2),
        ].join('\n'),
        output: Output.object({ schema: AnswerSchema }),
        maxOutputTokens: 3_000,
      });
      return result.output;
    },
  );
  return {
    forecastId: forecast.id,
    model,
    fit: value.fit,
    summary: value.summary,
    reasons: value.reasons,
    risks: value.risks,
    actions: value.actions.map((a) => ({
      action: a.action,
      by: /^\d{4}-\d{2}-\d{2}$/.test(a.by) ? a.by : null,
    })),
    questions: value.questions,
    ts: now(),
  };
}
