import { day, object, publicLink, type Row } from './notices.ts';

const fold = (value: unknown): string =>
  typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '';
export function checkEvidence(item: Row, source: Row, asOf: string): Row {
  asOf = day(asOf);
  const quote = fold(item.signal_quote),
    dateQuote = fold(item.source_date_quote),
    text = fold(source.text);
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
    String(item.source_publication_date) <= asOf &&
    ['new_building', 'funding', 'contract_end', 'procurement_plan'].includes(
      String(item.early_signal_type),
    );
  return {
    ...item,
    url: publicLink(source.url),
    content_kind: source.content_kind,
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
  const findings = report.findings.map((value) => {
    const item = object(value),
      id = String(item.id);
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
      candidates: findings.filter((f) => f.status === 'candidate_needs_review')
        .length,
      note: 'Text presence is checked. A reviewer must verify date meaning and buyer identity.',
    },
  };
}
