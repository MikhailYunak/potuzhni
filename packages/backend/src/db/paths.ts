import { existsSync } from 'node:fs';
import path from 'node:path';

/** Walks up from the current directory to the folder holding pnpm-workspace.yaml. */
function findWorkspaceRoot(start = process.cwd()): string {
  let dir = path.resolve(start);
  while (true) {
    if (existsSync(path.join(dir, 'pnpm-workspace.yaml'))) {
      return dir;
    }
    const parent = path.dirname(dir);
    if (parent === dir) {
      return path.resolve(start);
    }
    dir = parent;
  }
}

/**
 * Where the Viran parquet files (notices.parquet, documents.parquet) are.
 * Defaults to the folder `hf download` creates in the repo root; on a server
 * point VIRAN_PARQUET_DIR at wherever the files were downloaded (e.g. /data/viran).
 */
export const viranParquetDir = path.resolve(
  findWorkspaceRoot(),
  process.env.VIRAN_PARQUET_DIR ?? 'win-before-the-tender-drops/data',
);

export const noticesParquet = path.join(viranParquetDir, 'notices.parquet');
export const documentsParquet = path.join(viranParquetDir, 'documents.parquet');
