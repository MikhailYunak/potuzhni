import path from 'node:path';
import { DuckDBInstance } from '@duckdb/node-api';
import { parquetDir } from '../paths.js';

export interface CpvCount {
  /** 8-digit CPV code. */
  id: string;
  /** Notices in the dataset that use this code (notice or lot level). */
  count: number;
}

const sqlString = (value: string) => `'${value.replaceAll("'", "''")}'`;

/**
 * Counts how many notices use each CPV code, at notice and lot level, sorted
 * by code. The dataset writes codes as "33100000", "33100000-1" (with the
 * check digit) or, rarely, as a bare division like "33". All become the
 * 8-digit form.
 */
export async function countCpvCodes(): Promise<CpvCount[]> {
  const notices = sqlString(path.join(parquetDir, 'notices.parquet'));
  const instance = await DuckDBInstance.create(':memory:');
  const connection = await instance.connect();
  try {
    const reader = await connection.runAndReadAll(`
      WITH raw AS (
        SELECT notice_ref, unnest(cpv_codes) AS code FROM read_parquet(${notices})
        UNION ALL
        SELECT notice_ref, unnest(lot.cpv_codes) AS code
        FROM (SELECT notice_ref, unnest(lots) AS lot FROM read_parquet(${notices}))
      ),
      normalized AS (
        SELECT notice_ref, rpad(regexp_extract(code, '^([0-9]{2,8})', 1), 8, '0') AS id
        FROM raw
        WHERE regexp_matches(code, '^[0-9]{2,8}(-[0-9])?$')
      )
      SELECT id, count(DISTINCT notice_ref)::INTEGER AS count
      FROM normalized
      GROUP BY id
      ORDER BY id
    `);
    return reader.getRowObjects() as unknown as CpvCount[];
  } finally {
    connection.closeSync();
    instance.closeSync();
  }
}
