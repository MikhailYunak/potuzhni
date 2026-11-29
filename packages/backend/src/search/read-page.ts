import * as cheerio from 'cheerio';
import { config } from '../config/config.js';
import { toIsoDate } from '../pipeline/util.js';
import { cached } from './cache.js';

export interface Page {
  url: string;
  title: string;
  /** The publication date the page declares (meta tags, JSON-LD, <time>). */
  published: string | null;
  /** Main text, cut to a length an agent can read. */
  text: string;
}

const MAX_BYTES = 3_000_000;
const MAX_TEXT = 8_000;

async function download(url: string): Promise<string> {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(20_000),
    headers: {
      'user-agent': 'Mozilla/5.0 (compatible; potuzhni-research/1.0)',
      accept: 'text/html,application/xhtml+xml,text/plain',
    },
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const type = response.headers.get('content-type') ?? '';
  if (!/html|text\/plain/.test(type)) {
    await response.body?.cancel();
    throw new Error(`Cannot read ${type || 'this content type'}`);
  }
  const buffer = await response.arrayBuffer();
  if (buffer.byteLength > MAX_BYTES) throw new Error('Page too large');
  return new TextDecoder().decode(buffer);
}

function publishedDate($: cheerio.CheerioAPI): string | null {
  const meta = [
    'meta[property="article:published_time"]',
    'meta[property="og:published_time"]',
    'meta[name="date"]',
    'meta[name="publish-date"]',
    'meta[name="pubdate"]',
    'meta[itemprop="datePublished"]',
    'meta[name="dcterms.date"]',
    'meta[name="DC.date"]',
  ];
  for (const selector of meta) {
    const date = toIsoDate($(selector).attr('content'));
    if (date) return date;
  }
  for (const script of $('script[type="application/ld+json"]').toArray()) {
    const match = /"datePublished"\s*:\s*"([^"]+)"/.exec($(script).text());
    const date = toIsoDate(match?.[1]);
    if (date) return date;
  }
  return toIsoDate($('time[datetime]').first().attr('datetime'));
}

/** Reads a web page as plain text (cached on disk). */
export async function readPage(url: string): Promise<Page> {
  const { value } = await cached(config.paths.pageCacheDir, url, async () => {
    const html = await download(url);
    const $ = cheerio.load(html);
    const published = publishedDate($);
    $(
      'script, style, noscript, nav, footer, header, aside, form, svg',
    ).remove();
    const root = $('main').length
      ? $('main')
      : $('article').length
        ? $('article')
        : $('body');
    const text = root.text().replace(/\s+/g, ' ').trim().slice(0, MAX_TEXT);
    return {
      url,
      title: $('title').first().text().trim().slice(0, 300),
      published,
      text,
    };
  });
  return value;
}
