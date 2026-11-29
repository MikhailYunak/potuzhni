import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { type Favorite, FavoriteSchema } from '@org/contracts';
import { z } from 'zod';
import { config } from '../config/config.js';

// Saved forecasts, in one JSON file next to the runs
// (data/potuzhni/favorites.json). Writes go one at a time.

const file = () => path.join(config.paths.dataDir, 'favorites.json');

export async function loadFavorites(): Promise<Favorite[]> {
  try {
    return z
      .array(FavoriteSchema)
      .parse(JSON.parse(await readFile(file(), 'utf8')));
  } catch {
    return [];
  }
}

let queue: Promise<unknown> = Promise.resolve();

/** Changes the list under a lock and saves it atomically. */
export function updateFavorites(
  change: (list: Favorite[]) => Favorite[],
): Promise<Favorite[]> {
  const run = queue.then(async () => {
    const next = change(await loadFavorites());
    await mkdir(path.dirname(file()), { recursive: true });
    const tmp = `${file()}.tmp`;
    await writeFile(tmp, JSON.stringify(next, null, 2));
    await rename(tmp, file());
    return next;
  });
  queue = run.catch(() => undefined);
  return run;
}
