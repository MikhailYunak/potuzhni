// Which web pages count as official sources: the own sites of public bodies,
// their decision systems and the EU. Search results from anywhere else
// (news sites, blogs, social media, aggregators) never reach the agents.
// Edit freely: this is a tuning list.

/** Government domains by suffix, e.g. "lvm.fi" is not one but "x.gov.uk" is. */
export const OFFICIAL_SUFFIXES = [
  '.europa.eu',
  '.gov',
  '.gov.uk',
  '.gov.ie',
  '.gouv.fr',
  '.gob.es',
  '.gv.at',
  '.gov.pl',
  '.gov.it',
  '.admin.ch',
  '.bund.de',
  '.overheid.nl',
  '.government.nl',
  '.gc.ca',
  '.gov.au',
];

/** Public bodies by domain (subdomains included). */
export const OFFICIAL_DOMAINS = [
  'europa.eu',
  // Finland: government, agencies, public companies, parliament
  'valtioneuvosto.fi',
  'lvm.fi',
  'vm.fi',
  'ym.fi',
  'okm.fi',
  'stm.fi',
  'tem.fi',
  'intermin.fi',
  'defmin.fi',
  'puolustusvoimat.fi',
  'vayla.fi',
  'senaatti.fi',
  'ara.fi',
  'traficom.fi',
  'ely-keskus.fi',
  'avi.fi',
  'ymparisto.fi',
  'eduskunta.fi',
  'hankintailmoitukset.fi',
  'kuntaliitto.fi',
  'fingrid.fi',
  'hel.fi',
  'hus.fi',
  'hsl.fi',
  // Finnish wellbeing services counties with their own domain names
  'ekhva.fi',
  'siunsote.fi',
  'keusote.fi',
  'vakehyva.fi',
  'pirha.fi',
  // State rail and road infrastructure managers
  'rfi.it',
  'plk-sa.pl',
  'adif.es',
  'infrabel.be',
  'prorail.nl',
  'banenor.no',
  'gddkia.gov.pl',
  // Spanish official gazettes and regional governments
  'boe.es',
  'aragon.es',
  'xunta.gal',
  'euskadi.eus',
  'gva.es',
  'comunidad.madrid',
  // Sweden, Norway, Denmark, Germany, Austria, Poland: central government
  'regeringen.se',
  'riksdagen.se',
  'trafikverket.se',
  'boverket.se',
  'regjeringen.no',
  'stortinget.no',
  'ft.dk',
  'bundesregierung.de',
  'bundestag.de',
  'bmwk.de',
  'bmdv.bund.de',
  'parlament.gv.at',
  'sejm.gov.pl',
];

/** Host names that only public bodies use: decision systems, town halls. */
export const OFFICIAL_HOST_PATTERNS: RegExp[] = [
  /(^|\.)paatokset\./, // Finnish municipal decision portals
  /(^|\.)cloudnc\.fi$/, // CloudNC municipal decision system
  /(^|\.)oncloudos\.com$/, // Dynasty municipal decision system
  /(^|\.)ktweb\./, // Tweb municipal decision system
  /hyvinvointialue/, // Finnish wellbeing services counties
  /(^|\.)bip\./, // Polish public information bulletins
  /(^|\.)gmina[a-z-]*\.pl$/,
  /(^|\.)um\.[a-z-]+\.pl$/, // Polish city halls
  /(^|\.)comune\./, // Italian municipalities
  /(^|\.)regione\./, // Italian regions
  /(^|\.)ayuntamiento|(^|\.)ayto/, // Spanish municipalities
  /(^|\.)juntadeandalucia\.es$|(^|\.)gencat\.cat$|(^|\.)madrid\.es$/,
  /(^|\.)kommune\.(no|dk)$/,
  /(^|\.)kommun\.se$/,
  /(^|\.)(stadt|gemeinde|landkreis|kreis)[a-z-]*\.de$/,
  /(^|\.)rathaus\./,
  /(^|\.)mairie|(^|\.)ville-/,
  /(^|\.)gemeente\./,
];

/**
 * Finnish municipalities' own sites are `<name>.fi` (tampere.fi,
 * padasjoki.fi). Their names come from Statistics Finland's open
 * classification of municipalities, loaded once.
 */
export const FI_MUNICIPALITIES_URL =
  'https://data.stat.fi/api/classifications/v2/classifications/kunta_1_20250101/classificationItems?content=data&meta=max&lang=fi&format=json';
