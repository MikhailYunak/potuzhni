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
 * Where the dataset parquet files (notices.parquet, documents.parquet) are.
 * Defaults to `<repo>/data`; on a server point POTUZHNI_PARQUET_DIR at wherever
 * the files were downloaded (e.g. /data).
 */
export const datasetParquetDir = path.resolve(
  findWorkspaceRoot(),
  process.env.POTUZHNI_PARQUET_DIR ?? 'data',
);

export const noticesParquet = path.join(datasetParquetDir, 'notices.parquet');
export const documentsParquet = path.join(
  datasetParquetDir,
  'documents.parquet',
);
