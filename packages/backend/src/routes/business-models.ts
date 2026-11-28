import { BusinessModelFactory } from '@org/business-models';
import { Router } from 'express';
import { runBusinessModel } from '../agent/run-business-model.js';

export const businessModelsRouter: Router = Router();

businessModelsRouter.get('/', (_req, res) => {
  res.json({ businessModels: BusinessModelFactory.list() });
});

businessModelsRouter.post('/:id/run', async (req, res) => {
  const { id } = req.params;
  const { input } = req.body as { input?: string };

  if (!input) {
    res.status(400).json({ error: 'Missing "input" in request body.' });
    return;
  }

  try {
    const result = await runBusinessModel(id, input);
    res.json(result);
  } catch (error) {
    res.status(400).json({ error: (error as Error).message });
  }
});
