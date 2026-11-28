// Code checks of what the extraction model claims about a source.
// Ported from TS-script_buscar/src/evidence.ts (pre-existing work). New here: the PDF
// page locator, the timing anchor check, and gating on the hypothesis (the product
// must be named, and the source must support or contradict the hypothesis).

import { publicLink } from '../clients/search/web-search.js';
import { pdfPageAt } from '../clients/web/extract-text.js';
import { day, object, type Row } from './util.js';

/** Signal types that can become a review candidate. */
export const EARLY_SIGNAL_TYPES = [
  'new_building',
  'funding',
  'contract_end',
  'procurement_plan',
  'equipment_replacement',
];

/** Whitespace- and Unicode-normalized text, as the Evidence Reviewer compares it. */
export const fold = (value: unknown): string =>
  typeof value === 'string'
    ? value.normalize('NFC').replace(/\s+/g, ' ').trim()
    : '';

const LETTER = /\p{L}/u;

/**
 * A matching key for folded text that ignores hyphenation: PDF line breaks split
 * words as `tilava- raus` or `angio-ct- laite`, while a model copies `tilavaraus`
 * and `angio-ct-laite`. `map[i]` is the index in the folded text of key char `i`.
 */
function hyphenFree(text: string): { key: string; map: number[] } {
  const key: string[] = [];
  const map: number[] = [];
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (char === '-' && LETTER.test(text[i - 1] ?? '')) {
      const next = text[i + 1] ?? '';
      if (next === ' ') {
        i++; // line-break hyphen: drop it and the space after it
        continue;
      }
      if (LETTER.test(next)) continue; // hyphen inside a word
    }
    key.push(char);
    map.push(i);
  }
  return { key: key.join(''), map };
}

/**
 * Finds a quote in a source text. Returns the exact span of the (folded) source text
 * it matches, so evidence always quotes the source verbatim, or null when absent.
 * An exact match is tried first; then a match that ignores hyphenation.
 */
export function locateQuote(
  text: string,
  quote: string,
): { start: number; exact: string } | null {
  const folded = fold(text);
  const wanted = fold(quote);
  if (!wanted) return null;
  const at = folded.indexOf(wanted);
  if (at >= 0) return { start: at, exact: wanted };
  const source = hyphenFree(folded);
  const target = hyphenFree(wanted).key;
  const k = target ? source.key.indexOf(target) : -1;
  if (k < 0) return null;
  const start = source.map[k];
  const end = source.map[k + target.length - 1] + 1;
  return { start, exact: folded.slice(start, end) };
}

function validDay(value: unknown): value is string {
  try {
    return typeof value === 'string' && day(value) === value;
  } catch {
    return false;
  }
}

/** Why a finding is not a candidate (the first failing check), or null. */
function rejection(
  checks: Record<string, boolean>,
  signalType: string,
): string | null {
  if (!checks.fullText) return 'snippet_only';
  if (!checks.quoteFound) return 'quote_not_found';
  if (!checks.dateValid) return 'no_valid_publication_date';
  if (!checks.dateQuoteFound) return 'date_quote_not_found';
  if (!checks.notAfterAsOf) return 'published_after_as_of';
  if (!checks.productNamed) return 'product_not_named';
  if (!checks.related) return 'unrelated_to_hypothesis';
  if (!EARLY_SIGNAL_TYPES.includes(signalType)) return 'not_an_early_signal';
  return null;
}

/**
 * Checks one extracted finding against the text of its source: the signal quote
 * (≥ 20 chars) and the date quote occur in the text, the claimed publication date is
 * a real day not later than `asOf`, and the source is a full page, not a search
 * snippet. A finding that passes and names the product becomes a review candidate
 * when it supports the hypothesis, or counter-evidence when it contradicts it.
 */
export function checkEvidence(item: Row, source: Row, asOf: string): Row {
  const cutoff = day(asOf);
  const text = fold(source.text);
  const find = (value: unknown, min: number) =>
    fold(value).length >= min ? locateQuote(text, String(value)) : null;
  const quoteAt = find(item.signal_quote, 20);
  const dateAt = find(item.source_date_quote, 4);
  const anchorAt = find(item.timing_anchor_quote, 4);
  const quoteFound = quoteAt !== null;
  const dateQuoteFound = dateAt !== null;
  const dateValid = validDay(item.source_publication_date);
  const stance = item.hypothesis_stance;
  const checks = {
    fullText: source.content_kind === 'page',
    quoteFound,
    dateValid,
    dateQuoteFound,
    notAfterAsOf: dateValid && String(item.source_publication_date) <= cutoff,
    // Older reports have no product or stance fields; they keep the original rule.
    productNamed: item.product_mentioned !== false,
    related: stance === undefined || stance !== 'unrelated',
  };
  const signalType = String(item.early_signal_type);
  const failed = rejection(checks, signalType);
  const passedCode =
    checks.fullText &&
    quoteFound &&
    dateValid &&
    dateQuoteFound &&
    checks.notAfterAsOf &&
    checks.productNamed;
  const status =
    passedCode && stance === 'contradicts'
      ? 'counter_evidence'
      : failed === null
        ? 'candidate_needs_review'
        : 'research_only';
  const page =
    quoteAt && source.page_kind === 'pdf'
      ? pdfPageAt(text, quoteAt.start)
      : null;
  return {
    ...item,
    url: publicLink(source.url),
    content_kind: source.content_kind,
    page_kind: source.page_kind ?? null,
    locator: page ? `page ${page}` : null,
    quote_found_in_material: quoteFound,
    source_date_quote_found: dateQuoteFound,
    // The source's own wording of each quote (it can differ from the model's copy
    // only in hyphenation). Evidence for the reviewer uses these.
    signal_quote_exact: quoteAt?.exact ?? null,
    source_date_quote_exact: dateAt?.exact ?? null,
    source_date_status:
      dateValid && dateQuoteFound ? 'model_date_needs_review' : 'unsupported',
    timing_anchor:
      anchorAt && validDay(item.timing_anchor_date)
        ? { date: item.timing_anchor_date, quote: anchorAt.exact }
        : null,
    status,
    rejection: status === 'research_only' ? failed : null,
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
  const count = (status: string) =>
    findings.filter((f: Row) => f.status === status).length;
  return {
    ...report,
    as_of: date,
    findings,
    confirmed_cases: 0,
    tender_matching: 'not_run',
    evidence_check: {
      version: '2',
      checked: findings.length,
      candidates: count('candidate_needs_review'),
      counter_evidence: count('counter_evidence'),
      note: 'Text presence is checked. A reviewer must verify date meaning and buyer identity.',
    },
  };
}
