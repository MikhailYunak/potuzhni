// Code checks of what the extraction model claims about a source.
// Ported from TS-script_buscar/src/evidence.ts (pre-existing work); the PDF page
// locator is new.

import { publicLink } from '../clients/search/web-search.js';
import { pdfPageAt } from '../clients/web/extract-text.js';
import { day, object, type Row } from './util.js';

/** Signal types that can become a review candidate. */
export const EARLY_SIGNAL_TYPES = [
  'new_building',
  'funding',
  'contract_end',
  'procurement_plan',
];

const fold = (value: unknown): string =>
  typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '';

/**
 * Checks one extracted finding against the text of its source:
 * the signal quote (≥ 20 chars) and the date quote occur in the text, the claimed
 * publication date is a real day not later than `asOf`, and the source is a full
 * page, not a search snippet. Only then is it a review candidate.
 */
export function checkEvidence(item: Row, source: Row, asOf: string): Row {
  const cutoff = day(asOf);
  const quote = fold(item.signal_quote);
  const dateQuote = fold(item.source_date_quote);
  const text = fold(source.text);
  const quoteFound = quote.length >= 20 && text.includes(quote);
  const dateQuoteFound = dateQuote.length >= 4 && text.includes(dateQuote);
  let dateValid = false;
  try {
    dateValid =
      typeof item.source_publication_date === 'string' &&
      day(item.source_publication_date) === item.source_publication_date;
  } catch {
    /* Unknown dates stay unsupported. */
  }
  const eligible =
    source.content_kind === 'page' &&
    quoteFound &&
    dateValid &&
    dateQuoteFound &&
    String(item.source_publication_date) <= cutoff &&
    EARLY_SIGNAL_TYPES.includes(String(item.early_signal_type));
  const page =
    quoteFound && source.page_kind === 'pdf'
      ? pdfPageAt(text, text.indexOf(quote))
      : null;
  return {
    ...item,
    url: publicLink(source.url),
    content_kind: source.content_kind,
    page_kind: source.page_kind ?? null,
    locator: page ? `page ${page}` : null,
    quote_found_in_material: quoteFound,
    source_date_quote_found: dateQuoteFound,
    source_date_status:
      dateValid && dateQuoteFound ? 'model_date_needs_review' : 'unsupported',
    status: eligible ? 'candidate_needs_review' : 'research_only',
    tender_date: null,
    lead_days: null,
    note: 'A matching quote is not proof of a future tender. Purchase ideas are hypotheses. Publication dates need human verification.',
  };
}

/** Re-checks every finding of a saved search report against its sources. */
export function checkReport(input: unknown, asOf?: string): Row {
  const report = object(input);
  const date = day(asOf ?? report.as_of);
  if (!Array.isArray(report.sources) || !Array.isArray(report.findings))
    throw new Error('A search report needs sources and findings');
  const sources = new Map<string, Row>();
  for (const value of report.sources) {
    const source = object(value);
    if (typeof source.id !== 'string' || sources.has(source.id))
      throw new Error('Invalid or duplicate source ID');
    sources.set(source.id, source);
  }
  const seen = new Set<string>();
  const findings = report.findings.map((value: unknown) => {
    const item = object(value);
    const id = String(item.id);
    const source = sources.get(id);
    if (!source || seen.has(id))
      throw new Error('Missing source or duplicate finding ID');
    seen.add(id);
    return checkEvidence(item, source, date);
  });
  return {
    ...report,
    as_of: date,
    findings,
    confirmed_cases: 0,
    tender_matching: 'not_run',
    evidence_check: {
      version: '1',
      checked: findings.length,
      candidates: findings.filter(
        (f: Row) => f.status === 'candidate_needs_review',
      ).length,
      note: 'Text presence is checked. A reviewer must verify date meaning and buyer identity.',
    },
  };
}
