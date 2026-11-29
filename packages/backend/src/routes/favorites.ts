import {
  AddFavoriteSchema,
  type Favorite,
  type FavoritesResponse,
} from '@org/contracts';
import { type Router as ExpressRouter, Router } from 'express';
import { loadFavorites, updateFavorites } from '../favorites/store.js';
import { loadReport } from '../pipeline/store.js';
import { errorText, now } from '../pipeline/util.js';

export const favoritesRouter: ExpressRouter = Router();

/** GET /api/favorites: saved forecasts, newest first. */
favoritesRouter.get('/', async (_req, res) => {
  const favorites = await loadFavorites();
  const body: FavoritesResponse = {
    favorites: [...favorites].sort((a, b) =>
      b.savedAt.localeCompare(a.savedAt),
    ),
  };
  res.json(body);
});

/**
 * POST /api/favorites { runId, forecastId }: saves a forecast. The chain is
 * copied from the saved run on the server, never taken from the request.
 */
favoritesRouter.post('/', async (req, res) => {
  const parsed = AddFavoriteSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Give runId and forecastId' });
    return;
  }
  const { runId, forecastId } = parsed.data;
  let report: Awaited<ReturnType<typeof loadReport>>;
  try {
    report = await loadReport(runId);
  } catch (error) {
    res.status(400).json({ error: errorText(error) });
    return;
  }
  const forecast = report?.forecasts.find((f) => f.id === forecastId);
  if (!report || !forecast) {
    res.status(404).json({ error: 'No such run or forecast' });
    return;
  }
  const research = report.research.find(
    (r) => r.hypothesisId === forecast.hypothesisId,
  );
  const favorite: Favorite = {
    id: `${runId}:${forecastId}`,
    runId,
    savedAt: now(),
    input: report.input,
    hypothesis:
      report.hypotheses.find((h) => h.id === forecast.hypothesisId) ?? null,
    signal: research?.signals.find((s) => s.id === forecast.signalId) ?? null,
    forecast,
    validation:
      report.validations.find((v) => v.forecastId === forecastId) ?? null,
    place: report.places.find((p) => p.forecastId === forecastId) ?? null,
  };
  await updateFavorites((list) => [
    ...list.filter((f) => f.id !== favorite.id),
    favorite,
  ]);
  res.status(201).json(favorite);
});

/** DELETE /api/favorites/:id */
favoritesRouter.delete('/:id', async (req, res) => {
  const id = req.params.id;
  let found = false;
  await updateFavorites((list) => {
    found = list.some((f) => f.id === id);
    return list.filter((f) => f.id !== id);
  });
  res.status(found ? 204 : 404).end();
});
