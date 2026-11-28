import { lookup } from 'node:dns/promises';
import { request as httpRequest } from 'node:http';
import { request as httpsRequest } from 'node:https';
import type { LookupFunction } from 'node:net';
import { load } from 'cheerio';
import ipaddr from 'ipaddr.js';
import { publicLink } from './notices.ts';

export function isPublicAddress(address: string): boolean {
  try {
    const parsed = ipaddr.process(address);
    return parsed.range() === 'unicast';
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
export function pinnedLookup(address: {
  address: string;
  family: number;
}): LookupFunction {
  return (_host, options, callback) => {
    if (options.all) callback(null, [address]);
    else callback(null, address.address, address.family);
  };
}
export function extractText(body: string, contentType: string): string {
  if (!contentType.includes('html'))
    return body.replace(/\s+/g, ' ').trim().slice(0, 20000);
  const $ = load(body);
  $('script,style,noscript,svg,iframe,form,nav,footer').remove();
  $('br,p,div,article,section,h1,h2,h3,li,time,tr').each((_i, element) => {
    $(element).append('\n');
  });
  return $('body')
    .text()
    .replace(/[\t ]+/g, ' ')
    .replace(/\s*\n\s*/g, '\n')
    .trim()
    .slice(0, 20000);
}
export async function fetchPage(
  value: string,
): Promise<{ text: string; final_url: string; retrieved_at: string }> {
  let current = value;
  const deadline = Date.now() + 25000;
  for (let redirects = 0; redirects <= 3; redirects++) {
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
    const response = await new Promise<{
      status: number;
      location?: string;
      body: string;
      type: string;
    }>((resolve, reject) => {
      const request = (
        target.url.protocol === 'https:' ? httpsRequest : httpRequest
      )(
        target.url,
        {
          headers: {
            'User-Agent': 'ViranResearch/0.1',
            Accept: 'text/html,text/plain,application/json',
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
              body: '',
              type: '',
            });
            return;
          }
          const type = res.headers['content-type'] ?? '';
          if (
            status !== 200 ||
            !/^(text\/(html|plain)|application\/(json|xhtml\+xml))\b/i.test(
              type,
            ) ||
            (res.headers['content-encoding'] &&
              res.headers['content-encoding'] !== 'identity')
          ) {
            res.destroy();
            reject(new Error('Unsupported source response'));
            return;
          }
          let size = 0;
          const chunks: Buffer[] = [];
          res.on('data', (chunk: Buffer) => {
            size += chunk.length;
            if (size > 1000000) {
              res.destroy(new Error('Source too large'));
              return;
            }
            chunks.push(chunk);
          });
          res.on('error', reject);
          res.on('end', () => {
            try {
              const encoding =
                /charset=["']?([^;\s"']+)/i.exec(type)?.[1] ?? 'utf-8';
              const body = new TextDecoder(encoding).decode(
                Buffer.concat(chunks),
              );
              resolve({ status, body, type });
            } catch {
              reject(new Error('Unsupported source encoding'));
            }
          });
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
    const text = extractText(response.body, response.type);
    if (text.length < 40) throw new Error('Source has too little text');
    return { text, final_url: current, retrieved_at: new Date().toISOString() };
  }
  throw new Error('Too many source redirects');
}
