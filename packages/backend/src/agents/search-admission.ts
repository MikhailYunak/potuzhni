// "Is this search worth running?" checks on the generator's queries, in code.
// A query must find pre-tender evidence (decisions, plans, budgets, news), so a query
// aimed at a procurement notice portal is dropped: those pages are outcomes Y, not
// early signals X. Queries in syntax the search engines do not support are dropped too.

/** Procurement notice portals: their pages announce tenders, they do not predict them. */
const TENDER_PORTALS = [
  'hankintailmoitukset.fi',
  'hilma',
  'ted.europa.eu',
  'doffin.no',
  'e-avrop.com',
  'tendsign.com',
  'opic.com',
  'mercell.com',
  'evergabe',
  'service.bund.de',
  'eu-supply.com',
  'udbud.dk',
  'kommersannons',
  // tenderned.nl, etenders, find-tender, tenders.* …
  'tender',
];

export type QueryProblem = 'tender_portal' | 'unsupported_syntax' | 'too_long';

/** Why a query should not be searched, or null when it is fine. */
export function queryProblem(query: string): QueryProblem | null {
  const q = query.trim();
  if (q.length > 300 || q.split(/\s+/).length > 30) return 'too_long';
  // Several queries in one string, wildcard sites and boolean operators break the
  // Brave/Google query or silently change its meaning.
  if (/[;|]/.test(q) || /\bsite:\S*\*/i.test(q) || /\s(OR|AND)\s/.test(q))
    return 'unsupported_syntax';
  const sites = [...q.matchAll(/\bsite:(\S+)/gi)].map((m) =>
    m[1].toLowerCase(),
  );
  if (sites.some((site) => TENDER_PORTALS.some((p) => site.includes(p))))
    return 'tender_portal';
  return null;
}

/** Splits queries into the ones to search and the dropped ones with their reason. */
export function admitQueries(queries: string[]) {
  const kept: string[] = [];
  const dropped: { query: string; problem: QueryProblem }[] = [];
  for (const query of queries) {
    const problem = queryProblem(query);
    if (problem) dropped.push({ query, problem });
    else kept.push(query.trim());
  }
  return { kept, dropped };
}
