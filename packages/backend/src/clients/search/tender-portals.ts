// Procurement notice portals and tender aggregators. A page there announces a tender
// (the outcome Y); it is never an early signal X. The generator's search admission
// drops queries aimed at them, and the search tool does not read results from them.

const TENDER_PORTALS = [
  'hankintailmoitukset.fi', // Hilma (FI)
  'hilma',
  'tarjouspalvelu.fi', // Cloudia (FI)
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
  'openprocurements.com',
  'tendium', // tendium.ai / tendium.com aggregator
  'cloudia', // Cloudia tendering (FI)
  'hankintapulssi',
  'tarjouspyynto',
  // tenderned.nl, etenders.*, find-tender, tenders.*, tendersinfo …
  'tender',
];

/** True when a host name or `site:` operand belongs to a tender notice portal. */
export function isTenderPortal(host: string): boolean {
  const value = host.toLowerCase();
  return TENDER_PORTALS.some((portal) => value.includes(portal));
}

/** True when the URL points to a tender notice portal. Invalid URLs are not portals. */
export function isTenderPortalUrl(url: string): boolean {
  try {
    return isTenderPortal(new URL(url).hostname);
  } catch {
    return false;
  }
}
