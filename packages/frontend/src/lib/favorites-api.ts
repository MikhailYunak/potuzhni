import {
  type Favorite,
  FavoriteSchema,
  FavoritesResponseSchema,
} from '@org/contracts';
import { API_URL } from './runs/runs-api';

async function failure(res: Response, fallback: string): Promise<Error> {
  const data = (await res.json().catch(() => ({}))) as { error?: string };
  return new Error(data.error ?? `${fallback} (${res.status})`);
}

/** GET /api/favorites: saved forecasts, newest first. */
export async function fetchFavorites(
  signal?: AbortSignal,
): Promise<Favorite[]> {
  const res = await fetch(`${API_URL}/api/favorites`, { signal });
  if (!res.ok) throw await failure(res, 'Could not load favorites');
  return FavoritesResponseSchema.parse(await res.json()).favorites;
}

/** Saves a forecast of a run; the server copies its chain from the run. */
export async function addFavorite(
  runId: string,
  forecastId: string,
): Promise<Favorite> {
  const res = await fetch(`${API_URL}/api/favorites`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ runId, forecastId }),
  });
  if (!res.ok) throw await failure(res, 'Could not save');
  return FavoriteSchema.parse(await res.json());
}

export async function removeFavorite(id: string): Promise<void> {
  const res = await fetch(
    `${API_URL}/api/favorites/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
  );
  if (!res.ok && res.status !== 404)
    throw await failure(res, 'Could not remove');
}

export const favoriteId = (runId: string, forecastId: string) =>
  `${runId}:${forecastId}`;
