import { DeepAnalysisRequestSchema } from '@org/contracts';
import { type Router as ExpressRouter, Router } from 'express';
import { deepAnalysis, NotFoundError } from '../pipeline/deep-analysis.js';
import { errorText } from '../pipeline/util.js';

export const analysisRouter: ExpressRouter = Router();

/** POST /api/analysis { runId, forecastId, profile }: a deep analysis. */
analysisRouter.post('/', async (req, res) => {
  const parsed = DeepAnalysisRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res
      .status(400)
      .json({ error: parsed.error.issues[0]?.message ?? 'Bad request' });
    return;
  }
  try {
    res.json(await deepAnalysis(parsed.data));
  } catch (error) {
    res
      .status(error instanceof NotFoundError ? 404 : 502)
      .json({ error: errorText(error) });
  }
});
