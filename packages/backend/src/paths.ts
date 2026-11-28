import path from 'node:path';

/** The repository root (this file is packages/backend/src/paths.ts). */
export const workspaceRoot = path.resolve(import.meta.dirname, '../../..');

/** Folder with the dataset Parquet files: POTUZHNI_PARQUET_DIR or <repo>/data. */
export const parquetDir = path.resolve(
  workspaceRoot,
  process.env.POTUZHNI_PARQUET_DIR || 'data',
);
