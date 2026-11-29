import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

/**
 * A JSON value cached on disk under a hash of its key. Paid searches and page
 * reads are repeated across runs, so a rerun costs nothing.
 */
export async function cached<T>(
  dir: string,
  key: string,
  load: () => Promise<T>,
): Promise<{ value: T; hit: boolean }> {
  const file = path.join(
    dir,
    `${createHash('sha256').update(key).digest('hex').slice(0, 32)}.json`,
  );
  try {
    const saved = JSON.parse(await readFile(file, 'utf8')) as { value: T };
    return { value: saved.value, hit: true };
  } catch {
    const value = await load();
    await mkdir(dir, { recursive: true });
    await writeFile(file, JSON.stringify({ key, value }, null, 2)).catch(
      () => {},
    );
    return { value, hit: false };
  }
}
