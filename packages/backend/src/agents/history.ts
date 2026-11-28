import type { DuckDBValue } from '@duckdb/node-api';
import { queryRows } from '../db/dataset-db.js';
import { type AgentInput, type Evidence, evidenceSchema } from './contracts.js';

/** Read notice versions published as of the replay day. Omit raw text and contacts. */
export async function readAgentHistory(input: AgentInput): Promise<Evidence[]> {
  if (input.route !== 'A') return [];
  const params: DuckDBValue[] = [input.asOf];
  const bind = (value: string) => `$${params.push(value)}`;
  const countries = input.countries.map(bind).join(', ');
  const prefixes = [...new Set(input.products.flatMap((p) => p.cpvs))].map(
    (prefix) =>
      `len(list_filter(n.cpv_codes, lambda c: starts_with(c, ${bind(prefix)}))) > 0`,
  );
  const notices = await queryRows(
    `
    WITH scoped AS (
      SELECT n.*, row_number() OVER (
        PARTITION BY n.notice_type ORDER BY n.published_at DESC, n.notice_ref
      ) AS ordinal
      FROM notices n
      WHERE CAST(n.published_at AS DATE) <= $1::DATE
        AND n.country IN (${countries})
        AND n.notice_type IN ('award', 'prior_info', 'competition')
        AND n.buyer_name IS NOT NULL AND n.title IS NOT NULL AND n.url IS NOT NULL
        AND (${prefixes.join(' OR ')})
    )
    SELECT n.notice_ref, n.title, n.buyer_name, n.country, n.cpv_codes, n.url,
           n.notice_type, CAST(n.published_at AS DATE)::VARCHAR AS published_on,
           n.ted_fields->>'$.notice_subtype' AS subtype,
           n.ted_fields->>'$.renewal_max[0]' AS renewal_max,
           (SELECT min(try_cast(l.contract_end AS DATE))::VARCHAR
            FROM lots l WHERE l.notice_ref = n.notice_ref) AS contract_end,
           (SELECT string_agg(DISTINCT a.company, '; ' ORDER BY a.company)
            FROM awards a WHERE a.notice_ref = n.notice_ref) AS awardees,
           (SELECT min(a.tenders_received) FROM awards a
            WHERE a.notice_ref = n.notice_ref) AS min_bids
    FROM scoped n
    WHERE ordinal <= 20
    ORDER BY n.published_at DESC, n.notice_ref
  `,
    params,
  );
  const rows = new Map<string, Evidence>();
  for (const row of notices) {
    const publicationQuote = `Public notice date: ${row.published_on}`;
    const quote = String(row.title).slice(0, 600);
    const timingQuote = row.contract_end
      ? `Earliest disclosed lot end: ${row.contract_end}`
      : null;
    const sourceText = [
      publicationQuote,
      quote,
      `Notice class: ${row.notice_type}`,
      row.subtype ? `Source subtype: ${row.subtype}` : null,
      timingQuote,
      row.renewal_max ? `Maximum renewals: ${row.renewal_max}` : null,
      row.awardees
        ? `Named awardees: ${String(row.awardees).slice(0, 600)}`
        : null,
      row.min_bids != null
        ? `Lowest disclosed bid count: ${row.min_bids}`
        : null,
    ]
      .filter(Boolean)
      .join('\n');
    const parsed = evidenceSchema.safeParse({
      id: row.notice_ref,
      kind: 'notice',
      url: row.url,
      locator: String(row.notice_ref),
      sourceText,
      quote,
      publicationDate: row.published_on,
      publicationQuote,
      buyer: row.buyer_name,
      country: row.country,
      cpvs: row.cpv_codes,
      timingAnchor: timingQuote
        ? { date: row.contract_end, quote: timingQuote }
        : undefined,
    });
    if (parsed.success) rows.set(parsed.data.id, parsed.data);
  }
  return [...rows.values()];
}
