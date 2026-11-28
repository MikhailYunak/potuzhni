import path from 'node:path';
import '../config/load-env.js';
import { workspaceRoot } from '../config/workspace.js';

/**
 * Where the dataset parquet files (notices.parquet, documents.parquet) are.
 * Defaults to `<repo>/data`; on a server point POTUZHNI_PARQUET_DIR at wherever
 * the files were downloaded (e.g. /data).
 */
export const datasetParquetDir = path.resolve(
  workspaceRoot,
  process.env.POTUZHNI_PARQUET_DIR ?? 'data',
);

export const noticesParquet = path.join(datasetParquetDir, 'notices.parquet');
export const documentsParquet = path.join(
  datasetParquetDir,
  'documents.parquet',
);
