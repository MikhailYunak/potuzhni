// Page body -> plain text. HTML and text ported from TS-script_buscar/src/sources.ts
// (pre-existing work); PDF support is new.
import { load } from 'cheerio';
import { extractText as extractPdfPages, getDocumentProxy } from 'unpdf';

/** Plain-text cap for HTML, text and JSON pages. */
export const MAX_PAGE_TEXT = 20_000;
/**
 * PDFs (council minutes, budgets, procurement plans of 50+ pages) are longer; keep
 * more of them. The model only sees the passages that match the hypothesis.
 */
export const MAX_PDF_TEXT = 250_000;

/** HTML/text/JSON to text: drops scripts and navigation, keeps block breaks. */
export function extractText(body: string, contentType: string): string {
  if (!contentType.includes('html'))
    return body.replace(/\s+/g, ' ').trim().slice(0, MAX_PAGE_TEXT);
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
    .slice(0, MAX_PAGE_TEXT);
}

/**
 * PDF to text with `--- page N ---` markers (the same convention as the
 * `documents` view), so a quote can be located by page.
 */
export async function extractPdfText(bytes: Uint8Array): Promise<string> {
  // verbosity 0: PDF.js font warnings ("TT: undefined function") are noise here.
  const pdf = await getDocumentProxy(new Uint8Array(bytes), { verbosity: 0 });
  const { text } = await extractPdfPages(pdf, { mergePages: false });
  return text
    .map(
      (page, i) =>
        `--- page ${i + 1} ---\n${page.replace(/[\t ]+/g, ' ').trim()}`,
    )
    .join('\n')
    .slice(0, MAX_PDF_TEXT);
}

/** The PDF page that contains a character offset of extractPdfText output. */
export function pdfPageAt(text: string, offset: number): number | null {
  let page: number | null = null;
  for (const match of text.matchAll(/--- page (\d+) ---/g)) {
    if ((match.index ?? 0) > offset) break;
    page = Number(match[1]);
  }
  return page;
}
