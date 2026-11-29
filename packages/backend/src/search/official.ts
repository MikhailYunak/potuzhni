import { config } from '../config/config.js';
import {
  FI_MUNICIPALITIES_URL,
  OFFICIAL_DOMAINS,
  OFFICIAL_HOST_PATTERNS,
  OFFICIAL_SUFFIXES,
} from '../config/official-sources.js';
import { cached } from './cache.js';

// Decides whether a web page is an official source (config/official-sources.ts).

/** "Hämeenlinna" → "hameenlinna", as municipal domain names are written. */
const domainLabel = (name: string) =>
  name
    .toLowerCase()
    .replace(/[äå]/g, 'a')
    .replace(/ö/g, 'o')
    .replace(/[^a-z]/g, '');

let municipalities: Promise<Set<string>> | undefined;

/** Domain labels of Finnish municipalities (cached on disk). */
function finnishMunicipalities(): Promise<Set<string>> {
  municipalities ??= cached(
    config.paths.dataDir,
    FI_MUNICIPALITIES_URL,
    async () => {
      const response = await fetch(FI_MUNICIPALITIES_URL, {
        signal: AbortSignal.timeout(15_000),
      });
      if (!response.ok)
        throw new Error(`Statistics Finland: ${response.status}`);
      const items = (await response.json()) as {
        classificationItemNames: { name: string }[];
      }[];
      return items
        .map((i) => i.classificationItemNames[0]?.name ?? '')
        .filter(Boolean);
    },
  )
    .then(({ value }) => new Set(value.map(domainLabel)))
    .catch(() => {
      municipalities = undefined;
      return new Set<string>();
    });
  return municipalities;
}

/** True when the page belongs to a public body. */
export async function isOfficialUrl(url: string): Promise<boolean> {
  let host: string;
  try {
    host = new URL(url).hostname.toLowerCase().replace(/^www\./, '');
  } catch {
    return false;
  }
  if (OFFICIAL_SUFFIXES.some((s) => host.endsWith(s))) return true;
  if (OFFICIAL_DOMAINS.some((d) => host === d || host.endsWith(`.${d}`))) {
    return true;
  }
  if (OFFICIAL_HOST_PATTERNS.some((p) => p.test(host))) return true;
  if (host.endsWith('.fi')) {
    const label = host.split('.').at(-2) ?? '';
    return (await finnishMunicipalities()).has(label);
  }
  return false;
}
