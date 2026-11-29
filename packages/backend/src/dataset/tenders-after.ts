import path from 'node:path';
import { DuckDBInstance } from '@duckdb/node-api';
import type { Notice } from '@org/contracts';
import { parquetDir } from '../paths.js';

export interface TenderNotice extends Notice {
  description: string;
}

const sqlString = (value: string) => `'${value.replaceAll("'", "''")}'`;

/**
 * Calls for competition and prior information notices published on or after
 * `from` in the countries, one per procedure (its first notice). These are the real tenders Y; read them only
 * after the forecasts are frozen.
 */
export async function tendersAfter(
  from: string,
  countries: string[],
): Promise<TenderNotice[]> {
  const notices = sqlString(path.join(parquetDir, 'notices.parquet'));
  const instance = await DuckDBInstance.create(':memory:');
  const connection = await instance.connect();
  try {
    const reader = await connection.runAndReadAll(`
      WITH n AS (
        SELECT notice_ref, coalesce(tender_id::VARCHAR, notice_ref) AS tender_id,
               notice_type,
               coalesce(title, '') AS title, coalesce(buyer_name, '') AS buyer,
               url, published_at::DATE AS d,
               left(coalesce(description, ''), 400) AS description,
               list_distinct(list_concat(
                 coalesce(cpv_codes, []),
                 coalesce(flatten(list_transform(lots, lambda l: coalesce(l.cpv_codes, []))), [])
               )) AS cpvs
        FROM read_parquet(${notices})
        WHERE notice_type IN ('competition', 'prior_info')
          AND published_at::DATE >= DATE ${sqlString(from)}
          ${countries.length ? `AND country IN (${countries.map(sqlString).join(', ')})` : ''}
      )
      SELECT arg_min(notice_ref, d) AS id, arg_min(notice_type, d) AS kind,
             arg_min(title, d) AS title,
             arg_min(buyer, d) AS buyer, arg_min(url, d) AS url,
             strftime(min(d), '%Y-%m-%d') AS date,
             arg_min(description, d) AS description,
             arg_min(cpvs, d) AS cpv
      FROM n GROUP BY tender_id ORDER BY date
    `);
    return reader.getRowObjectsJson().map((row) => ({
      id: String(row.id),
      kind: row.kind === 'prior_info' ? 'prior_info' : 'competition',
      title: String(row.title ?? ''),
      buyer: String(row.buyer ?? ''),
      url: row.url ? String(row.url) : null,
      date: String(row.date),
      description: String(row.description ?? ''),
      cpv: Array.isArray(row.cpv)
        ? row.cpv.map((c) => String(c).slice(0, 8))
        : [],
      city: null,
    }));
  } finally {
    connection.closeSync();
    instance.closeSync();
  }
}
