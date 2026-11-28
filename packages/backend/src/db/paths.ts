import path from 'node:path';
import '../config/load-env.js';
import { workspaceRoot } from '../config/workspace.js';

/**
 * Where the Viran parquet files (notices.parquet, documents.parquet) are.
 * Defaults to `<repo>/data`; on a server point VIRAN_PARQUET_DIR at wherever
 * the files were downloaded (e.g. /data).
 */
export const viranParquetDir = path.resolve(
  workspaceRoot,
  process.env.VIRAN_PARQUET_DIR ?? 'data',
);

export const noticesParquet = path.join(viranParquetDir, 'notices.parquet');
export const documentsParquet = path.join(viranParquetDir, 'documents.parquet');
