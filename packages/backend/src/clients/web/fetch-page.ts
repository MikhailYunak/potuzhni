// Fetches one public web page or PDF as plain text.
// Ported from TS-script_buscar/src/sources.ts (pre-existing work); PDF support is new.
//
// Guards against server-side request forgery: only http(s) on ports 80/443, every
// DNS answer must be a public unicast address, the checked address is pinned for
// the connection, and each redirect is checked again.
import { lookup } from 'node:dns/promises';
import { request as httpRequest } from 'node:http';
import { request as httpsRequest } from 'node:https';
import type { LookupFunction } from 'node:net';
import ipaddr from 'ipaddr.js';
import { publicLink } from '../search/web-search.js';
import { extractPdfText, extractText } from './extract-text.js';

export type PageKind = 'html' | 'text' | 'json' | 'pdf';

export interface FetchedPage {
  text: string;
  final_url: string;
  retrieved_at: string;
  page_kind: PageKind;
}

const MAX_PAGE_BYTES = 1_000_000;
const MAX_PDF_BYTES = 10_000_000;
const TIMEOUT_MS = 25_000;
const MAX_REDIRECTS = 3;
const SUPPORTED = /^(text\/(html|plain)|application\/(json|xhtml\+xml|pdf))\b/i;

export function isPublicAddress(address: string): boolean {
  try {
    return ipaddr.process(address).range() === 'unicast';
  } catch {
    return false;
  }
}

export async function publicTarget(value: string) {
  const url = new URL(publicLink(value));
  if (url.port && !['80', '443'].includes(url.port))
    throw new Error('Unsupported source port');
  const host = url.hostname.replace(/^\[|\]$/g, '');
  const addresses = ipaddr.isValid(host)
    ? [{ address: host, family: ipaddr.parse(host).kind() === 'ipv4' ? 4 : 6 }]
    : await lookup(host, { all: true });
  const address = addresses[0];
  if (!address || addresses.some((a) => !isPublicAddress(a.address)))
    throw new Error('Source address is not public');
  return { url, address };
}

/** A DNS lookup that always answers with the address checked before. */
export function pinnedLookup(address: {
  address: string;
  family: number;
}): LookupFunction {
  return (_host, options, callback) => {
    if (options.all) callback(null, [address]);
    else callback(null, address.address, address.family);
  };
}

function kindOf(type: string): PageKind {
  if (/pdf/i.test(type)) return 'pdf';
  if (/json/i.test(type)) return 'json';
  if (/html/i.test(type)) return 'html';
  return 'text';
}

interface RawResponse {
  status: number;
  location?: string;
  body: Buffer;
  type: string;
}

export async function fetchPage(value: string): Promise<FetchedPage> {
  let current = value;
  const deadline = Date.now() + TIMEOUT_MS;
  for (let redirects = 0; redirects <= MAX_REDIRECTS; redirects++) {
    const remaining = deadline - Date.now();
    if (remaining <= 0) throw new Error('Source timeout');
    // Bound DNS resolution as well as the HTTP request.
    let timer: ReturnType<typeof setTimeout> | undefined;
    const target = await Promise.race([
      publicTarget(current),
      new Promise<never>((_resolve, reject) => {
        timer = setTimeout(
          () => reject(new Error('Source timeout')),
          remaining,
        );
      }),
    ]).finally(() => {
      if (timer) clearTimeout(timer);
    });
    const response = await new Promise<RawResponse>((resolve, reject) => {
      const request = (
        target.url.protocol === 'https:' ? httpsRequest : httpRequest
      )(
        target.url,
        {
          headers: {
            'User-Agent': 'PotuzhniResearch/0.1',
            Accept: 'text/html,text/plain,application/json,application/pdf',
            'Accept-Encoding': 'identity',
          },
          // Pin the checked address. Redirects get a new DNS and IP check.
          lookup: pinnedLookup(target.address),
          signal: AbortSignal.timeout(Math.max(1, deadline - Date.now())),
        },
        (res) => {
          const status = res.statusCode ?? 0;
          if ([301, 302, 303, 307, 308].includes(status)) {
            res.destroy();
            resolve({
              status,
              location: res.headers.location,
              body: Buffer.alloc(0),
              type: '',
            });
            return;
          }
          const type = res.headers['content-type'] ?? '';
          if (
            status !== 200 ||
            !SUPPORTED.test(type) ||
            (res.headers['content-encoding'] &&
              res.headers['content-encoding'] !== 'identity')
          ) {
            res.destroy();
            reject(new Error('Unsupported source response'));
            return;
          }
          const limit = kindOf(type) === 'pdf' ? MAX_PDF_BYTES : MAX_PAGE_BYTES;
          let size = 0;
          const chunks: Buffer[] = [];
          res.on('data', (chunk: Buffer) => {
            size += chunk.length;
            if (size > limit) {
              res.destroy(new Error('Source too large'));
              return;
            }
            chunks.push(chunk);
          });
          res.on('error', reject);
          res.on('end', () =>
            resolve({ status, body: Buffer.concat(chunks), type }),
          );
        },
      );
      request.on('error', reject);
      request.end();
    });
    if (response.location) {
      current = new URL(response.location, target.url).href;
      continue;
    }
    if (response.status !== 200) throw new Error('Invalid source redirect');
    const kind = kindOf(response.type);
    let text: string;
    if (kind === 'pdf') {
      text = await extractPdfText(response.body);
    } else {
      const encoding =
        /charset=["']?([^;\s"']+)/i.exec(response.type)?.[1] ?? 'utf-8';
      let body: string;
      try {
        body = new TextDecoder(encoding).decode(response.body);
      } catch {
        throw new Error('Unsupported source encoding');
      }
      text = extractText(body, response.type);
    }
    if (text.replace(/--- page \d+ ---/g, '').trim().length < 40)
      throw new Error('Source has too little text');
    return {
      text,
      final_url: current,
      retrieved_at: new Date().toISOString(),
      page_kind: kind,
    };
  }
  throw new Error('Too many source redirects');
}
