import { type DuckDBValue, StatementType } from '@duckdb/node-api';
import { getDatasetDb, queryRows, type Row } from './dataset-db.js';

// Typed read functions over the dataset views (see dataset-db.ts). These are what
// routes and agent tools should call; each returns small JSON-safe row lists.

const MAX_LIMIT = 500;

const clampLimit = (limit: number | undefined, fallback = 50) =>
  Math.min(Math.max(Math.trunc(limit ?? fallback), 1), MAX_LIMIT);

/** Collects WHERE conditions and their positional $n parameters. */
class Where {
  private readonly conditions: string[] = [];
  readonly params: DuckDBValue[] = [];

  /** Registers a parameter value and returns its placeholder ($1, $2, ...). */
  p(value: DuckDBValue): string {
    this.params.push(value);
    return `$${this.params.length}`;
  }

  add(condition: string): this {
    this.conditions.push(condition);
    return this;
  }

  toString(): string {
    return this.conditions.length
      ? `WHERE ${this.conditions.join(' AND ')}`
      : '';
  }
}

const has = (value: string | undefined): value is string =>
  value !== undefined && value.trim() !== '';

/** Condition: any CPV code in the list column starts with the prefix. */
const cpvCondition = (where: Where, column: string, prefix: string) =>
  `len(list_filter(${column}, lambda c: starts_with(c, ${where.p(prefix)}))) > 0`;

/** Row counts, notice types, countries and date range: a quick look at the data. */
export async function getOverview(): Promise<Row> {
  const [counts] = await queryRows(`
    SELECT (SELECT count(*)::INTEGER FROM notices) AS notices,
           (SELECT count(DISTINCT tender_id)::INTEGER FROM notices) AS tenders,
           (SELECT count(*)::INTEGER FROM lots) AS lots,
           (SELECT count(*)::INTEGER FROM awards) AS awards,
           (SELECT count(*)::INTEGER FROM documents) AS documents,
           (SELECT min(published_at) FROM notices) AS first_published,
           (SELECT max(published_at) FROM notices) AS last_published`);
  const noticeTypes = await queryRows(`
    SELECT notice_type, count(*)::INTEGER AS notices
    FROM notices GROUP BY 1 ORDER BY 2 DESC`);
  const countries = await queryRows(`
    SELECT country, count(*)::INTEGER AS notices, count(DISTINCT tender_id)::INTEGER AS tenders
    FROM notices GROUP BY 1 ORDER BY 2 DESC`);
  return { ...counts, noticeTypes, countries };
}

export interface NoticeSearch {
  /** Case-insensitive text match on title and description. */
  q?: string;
  country?: string;
  noticeType?:
    | 'prior_info'
    | 'competition'
    | 'award'
    | 'modification'
    | 'cancellation';
  /** CPV code prefix, e.g. "33" (medical equipment) or "39130" (office furniture). */
  cpvPrefix?: string;
  /** Case-insensitive match on buyer name. */
  buyer?: string;
  buyerId?: string;
  /** Published on or after this date (YYYY-MM-DD). */
  from?: string;
  /** Published before this date (YYYY-MM-DD). */
  to?: string;
  limit?: number;
}

/** Finds notices by text, country, type, CPV, buyer and publication date. Newest first. */
export async function searchNotices(search: NoticeSearch = {}): Promise<Row[]> {
  const w = new Where();
  if (has(search.q)) {
    const q = w.p(`%${search.q}%`);
    w.add(`(title ILIKE ${q} OR description ILIKE ${q})`);
  }
  if (has(search.country))
    w.add(`country = ${w.p(search.country.toUpperCase())}`);
  if (has(search.noticeType)) w.add(`notice_type = ${w.p(search.noticeType)}`);
  if (has(search.cpvPrefix))
    w.add(cpvCondition(w, 'cpv_codes', search.cpvPrefix));
  if (has(search.buyer)) w.add(`buyer_name ILIKE ${w.p(`%${search.buyer}%`)}`);
  if (has(search.buyerId)) w.add(`buyer_id = ${w.p(search.buyerId)}`);
  if (has(search.from)) w.add(`published_at >= ${w.p(search.from)}::DATE`);
  if (has(search.to)) w.add(`published_at < ${w.p(search.to)}::DATE`);

  return queryRows(
    `SELECT notice_ref, tender_id, notice_type, published_at, country, title,
            buyer_name, buyer_id, cpv_codes, value, currency, deadline, url
     FROM notices ${w}
     ORDER BY published_at DESC
     LIMIT ${clampLimit(search.limit)}`,
    w.params,
  );
}

/** Everything about one procedure: summary, notices in order, lots, awards, TED fields, documents. */
export async function getTender(tenderId: string): Promise<Row | null> {
  const [tender] = await queryRows(
    'SELECT * FROM tenders WHERE tender_id = $1',
    [tenderId],
  );
  if (!tender) {
    return null;
  }
  const [notices, lots, awards, tedExtra, documents] = await Promise.all([
    queryRows(
      `SELECT notice_ref, notice_type, published_at, title, description, buyer_name,
              procedure_type, cpv_codes, nuts_codes, value, currency, deadline, url
       FROM notices WHERE tender_id = $1 ORDER BY published_at`,
      [tenderId],
    ),
    queryRows(
      `SELECT notice_ref, notice_type, lot_ref, title, cpv_codes, value, currency,
              contract_start, contract_end, contract_duration_days
       FROM lots WHERE tender_id = $1 ORDER BY published_at, lot_ref`,
      [tenderId],
    ),
    queryRows(
      `SELECT notice_ref, lot_ref, company, company_country, value, currency,
              awarded_at, tenders_received
       FROM awards WHERE tender_id = $1 ORDER BY awarded_at, lot_ref`,
      [tenderId],
    ),
    queryRows(
      `SELECT * EXCLUDE (tender_id) FROM ted_extra WHERE tender_id = $1 ORDER BY published_at`,
      [tenderId],
    ),
    queryRows(
      `SELECT document_id, notice_ref, filename, extraction, unread, text_length
       FROM documents WHERE tender_id = $1 ORDER BY document_id`,
      [tenderId],
    ),
  ]);
  return { ...tender, notices, lots, awards, tedExtra, documents };
}

export interface ExpiringContractsSearch {
  /** Contract ends on or after this date (YYYY-MM-DD). Default: today. */
  from?: string;
  /** Contract ends on or before this date (YYYY-MM-DD). Default: one year after `from`. */
  to?: string;
  country?: string;
  cpvPrefix?: string;
  /** Only contracts whose award had a single bid (a weak incumbent). */
  singleBidOnly?: boolean;
  limit?: number;
}

/**
 * Awarded lots whose contract ends in a date window: the buyer will likely have
 * to tender again. Joined with the winner, the bid count and the TED renewal limit.
 */
export async function findExpiringContracts(
  search: ExpiringContractsSearch = {},
): Promise<Row[]> {
  const w = new Where();
  const from = w.p(
    has(search.from) ? search.from : new Date().toISOString().slice(0, 10),
  );
  w.add(`l.notice_type = 'award'`).add(`l.contract_end >= ${from}::DATE`);
  w.add(
    has(search.to)
      ? `l.contract_end <= ${w.p(search.to)}::DATE`
      : `l.contract_end <= ${from}::DATE + INTERVAL 1 YEAR`,
  );
  if (has(search.country))
    w.add(`l.country = ${w.p(search.country.toUpperCase())}`);
  if (has(search.cpvPrefix))
    w.add(cpvCondition(w, 'l.cpv_codes', search.cpvPrefix));
  if (search.singleBidOnly) w.add('a.tenders_received = 1');

  return queryRows(
    `SELECT l.contract_end, l.contract_start, l.contract_duration_days,
            l.country, l.buyer_name, l.buyer_id, l.title, l.cpv_codes,
            l.value, l.currency,
            a.company AS incumbent, a.company_country AS incumbent_country,
            a.tenders_received, a.awarded_at,
            t.renewal_max, t.framework, t.eu_funds,
            l.tender_id, l.notice_ref, n.url
     FROM lots AS l
     LEFT JOIN awards AS a
       ON a.notice_ref = l.notice_ref AND coalesce(a.lot_ref, '') = coalesce(l.lot_ref, '')
     LEFT JOIN ted_extra AS t ON t.notice_ref = l.notice_ref
     LEFT JOIN (SELECT notice_ref, any_value(url) AS url FROM notices GROUP BY 1) AS n
       ON n.notice_ref = l.notice_ref
     ${w}
     ORDER BY l.contract_end
     LIMIT ${clampLimit(search.limit)}`,
    w.params,
  );
}

export interface SingleBidSearch {
  country?: string;
  cpvPrefix?: string;
  /** Awarded on or after this date (YYYY-MM-DD). */
  from?: string;
  limit?: number;
}

/** Awards that received a single bid: incumbents that won uncontested. Newest first. */
export async function findSingleBidAwards(
  search: SingleBidSearch = {},
): Promise<Row[]> {
  const w = new Where().add('tenders_received = 1');
  if (has(search.country))
    w.add(`country = ${w.p(search.country.toUpperCase())}`);
  if (has(search.cpvPrefix))
    w.add(cpvCondition(w, 'cpv_codes', search.cpvPrefix));
  if (has(search.from)) {
    w.add(
      `coalesce(awarded_at, published_at::DATE) >= ${w.p(search.from)}::DATE`,
    );
  }
  return queryRows(
    `SELECT awarded_at, published_at, country, buyer_name, company, company_country,
            value, currency, cpv_codes, tender_id, notice_ref, lot_ref
     FROM awards ${w}
     ORDER BY coalesce(awarded_at, published_at::DATE) DESC
     LIMIT ${clampLimit(search.limit)}`,
    w.params,
  );
}

export interface DocumentSearch {
  /** Text to find (case-insensitive). */
  q: string;
  tenderId?: string;
  limit?: number;
}

/**
 * Finds documents whose text contains `q` and returns a snippet around the first
 * match, with the PDF page number of the match when the text has page markers.
 */
export async function searchDocuments(search: DocumentSearch): Promise<Row[]> {
  const w = new Where();
  const q = w.p(search.q);
  w.add(`text ILIKE '%' || ${q} || '%'`);
  if (has(search.tenderId)) w.add(`tender_id = ${w.p(search.tenderId)}`);

  return queryRows(
    `WITH hits AS (
       SELECT document_id, tender_id, notice_ref, filename, text_length,
              strpos(lower(text), lower(${q})) AS pos, text
       FROM documents ${w}
       LIMIT ${clampLimit(search.limit, 20)}
     )
     SELECT document_id, tender_id, notice_ref, filename, text_length, pos AS match_at,
            list_last(regexp_extract_all(substr(text, 1, pos), '--- page (\\d+) ---', 1)) AS page,
            substr(text, greatest(pos - 300, 1), 700) AS snippet
     FROM hits`,
    w.params,
  );
}

/** A slice of one document's text (documents can be very long). */
export async function getDocumentText(
  documentId: number,
  offset = 0,
  length = 5000,
): Promise<Row | null> {
  const start = Math.max(0, Math.trunc(offset)) + 1;
  const size = Math.min(Math.max(1, Math.trunc(length)), 50_000);
  const [doc] = await queryRows(
    `SELECT document_id, tender_id, notice_ref, filename, extraction, unread, text_length,
            substr(text, ${start}, ${size}) AS text
     FROM documents WHERE document_id = ${Math.trunc(documentId)}`,
  );
  return doc ?? null;
}

/**
 * Runs one read-only SELECT (for exploring the data while building). Anything
 * other than a single SELECT is rejected, and the row count is capped.
 */
export async function runReadOnlySql(sql: string, limit = 200): Promise<Row[]> {
  const db = await getDatasetDb();
  const con = await db.connect();
  try {
    const statements = await con.extractStatements(sql);
    if (statements.count !== 1) {
      throw new Error('Send exactly one SQL statement.');
    }
    const prepared = await statements.prepare(0);
    if (prepared.statementType !== StatementType.SELECT) {
      throw new Error('Only SELECT statements are allowed.');
    }
    const body = sql.trim().replace(/;\s*$/, '');
    const reader = await con.runAndReadAll(
      `SELECT * FROM (${body}) LIMIT ${clampLimit(limit, 200)}`,
    );
    return reader.getRowObjectsJson() as Row[];
  } finally {
    con.closeSync();
  }
}
