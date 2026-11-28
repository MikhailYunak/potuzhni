import { existsSync } from 'node:fs';
import { type DuckDBValue, DuckDBInstance } from '@duckdb/node-api';
import {
  documentsParquet,
  noticesParquet,
  datasetParquetDir,
} from './paths.js';

export type Row = Record<string, unknown>;

const sqlString = (value: string) =>
  `'${value.replaceAll('\\', '/').replaceAll("'", "''")}'`;

/**
 * Views over the dataset parquet files (the Viran PromptHack dataset). Nothing is copied: every query reads the
 * parquet files directly. The views only reshape the data so queries stay short.
 *
 * - notices:   one row per published notice (rows without a type or date dropped)
 * - lots:      lots unnested from notices, with contract start/end
 * - awards:    awards unnested from notices, with winner and bid count
 * - ted_extra: useful TED eForms fields parsed out of the ted_fields JSON
 * - documents: one row per document file with its extracted text
 * - tenders:   one row per procedure (tender_id) with its notice history
 */
function viewStatements(): string[] {
  const notices = sqlString(noticesParquet);
  const documents = sqlString(documentsParquet);

  return [
    `CREATE VIEW notices AS
     SELECT tender_id::VARCHAR AS tender_id, notice_ref, notice_type,
            published_at::TIMESTAMP AS published_at, source, country, title, description,
            buyer_name, buyer_id, procedure_type, contracting_system, cpv_codes, nuts_codes,
            value, currency, deadline::TIMESTAMP AS deadline, url, documents_url,
            lots, awards, ted_fields, raw
     FROM read_parquet(${notices})
     WHERE notice_type IS NOT NULL`,

    `CREATE VIEW lots AS
     SELECT n.tender_id, n.notice_ref, n.notice_type, n.published_at, n.country,
            n.buyer_id, n.buyer_name,
            struct_extract(n.l, 'lot_ref') AS lot_ref,
            struct_extract(n.l, 'title') AS title,
            struct_extract(n.l, 'description') AS description,
            coalesce(nullif(struct_extract(n.l, 'cpv_codes'), []), n.cpv_codes) AS cpv_codes,
            struct_extract(n.l, 'value') AS value,
            struct_extract(n.l, 'currency') AS currency,
            struct_extract(n.l, 'contract_start') AS contract_start,
            struct_extract(n.l, 'contract_end') AS contract_end,
            struct_extract(n.l, 'contract_duration_days') AS contract_duration_days
     FROM (SELECT *, unnest(lots) AS l FROM notices) AS n`,

    `CREATE VIEW awards AS
     SELECT n.tender_id, n.notice_ref, n.published_at, n.country, n.buyer_id, n.buyer_name,
            n.cpv_codes,
            struct_extract(n.a, 'lot_ref') AS lot_ref,
            struct_extract(n.a, 'company') AS company,
            struct_extract(n.a, 'company_id') AS company_id,
            struct_extract(n.a, 'company_country') AS company_country,
            struct_extract(n.a, 'value') AS value,
            struct_extract(n.a, 'currency') AS currency,
            struct_extract(n.a, 'awarded_at') AS awarded_at,
            struct_extract(n.a, 'tenders_received') AS tenders_received
     FROM (SELECT *, unnest(awards) AS a FROM notices) AS n`,

    `CREATE VIEW ted_extra AS
     SELECT tender_id, notice_ref, notice_type, published_at,
            ted_fields->>'$.notice_subtype' AS notice_subtype,
            ted_fields->>'$.eu_funds[0]' AS eu_funds,
            ted_fields->>'$.framework[0]' AS framework,
            ted_fields->>'$.dps[0]' AS dps,
            TRY_CAST(ted_fields->>'$.renewal_max[0]' AS INTEGER) AS renewal_max,
            TRY_CAST(left(ted_fields->>'$.duration_start[0]', 10) AS DATE) AS duration_start,
            TRY_CAST(left(ted_fields->>'$.duration_end[0]', 10) AS DATE) AS duration_end,
            ted_fields->>'$.sme_suitable[0]' AS sme_suitable,
            ted_fields->>'$.buyer_legal_type[0]' AS buyer_legal_type,
            ted_fields->'$.main_activity' AS main_activity,
            ted_fields->'$.central_purchasing' AS central_purchasing,
            ted_fields->'$.award_criteria' AS award_criteria,
            ted_fields->'$.selection_criteria' AS selection_criteria
     FROM notices
     WHERE ted_fields IS NOT NULL`,

    `CREATE VIEW documents AS
     SELECT document_id, tender_id::VARCHAR AS tender_id, notice_ref, filename, file_path,
            extraction, unread, length(text) AS text_length, text
     FROM read_parquet(${documents})`,

    `CREATE VIEW tenders AS
     SELECT n.tender_id,
            any_value(n.country) AS country,
            any_value(n.buyer_id) FILTER (WHERE n.buyer_id IS NOT NULL) AS buyer_id,
            any_value(n.buyer_name) FILTER (WHERE n.buyer_name IS NOT NULL) AS buyer_name,
            arg_min(n.title, n.published_at) AS title,
            min(n.published_at) AS first_published,
            max(n.published_at) AS last_published,
            count(*) AS notice_count,
            list(n.notice_type ORDER BY n.published_at) AS history,
            bool_or(n.notice_type = 'prior_info') AS has_prior_info,
            bool_or(n.notice_type = 'competition') AS has_competition,
            bool_or(n.notice_type = 'award') AS has_award
     FROM notices AS n
     GROUP BY n.tender_id`,
  ];
}

let instancePromise: Promise<DuckDBInstance> | undefined;

async function createInstance(): Promise<DuckDBInstance> {
  for (const file of [noticesParquet, documentsParquet]) {
    if (!existsSync(file)) {
      throw new Error(
        `Dataset parquet file not found: ${file}. Download the dataset ` +
          '(hf download viran-ai/win-before-the-tender-drops --repo-type dataset ' +
          '--include "data/*" --local-dir .) or set POTUZHNI_PARQUET_DIR.',
      );
    }
  }

  // In-memory database: only the view definitions live here, the data stays in parquet.
  const instance = await DuckDBInstance.create(':memory:');
  const con = await instance.connect();
  try {
    await con.run(`SET TimeZone = 'UTC'`);
    for (const sql of viewStatements()) {
      await con.run(sql);
    }
    // Queries may only read files inside the parquet folder; then freeze the settings
    // so a query cannot loosen them again.
    await con.run(
      `SET allowed_directories = [${sqlString(datasetParquetDir)}]`,
    );
    await con.run('SET enable_external_access = false');
    await con.run('SET lock_configuration = true');
  } finally {
    con.closeSync();
  }
  return instance;
}

/** The shared DuckDB instance with the dataset views, created on first use. */
export function getDatasetDb(): Promise<DuckDBInstance> {
  instancePromise ??= createInstance().catch((error) => {
    instancePromise = undefined;
    throw error;
  });
  return instancePromise;
}

/** Runs one query on a fresh connection and returns the rows as JSON-safe objects. */
export async function queryRows(
  sql: string,
  params: DuckDBValue[] = [],
): Promise<Row[]> {
  const db = await getDatasetDb();
  const con = await db.connect();
  try {
    const reader = await con.runAndReadAll(sql, params);
    return reader.getRowObjectsJson() as Row[];
  } finally {
    con.closeSync();
  }
}
