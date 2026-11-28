// Writes a search report as linked Obsidian notes: one run note, Signals, Sources
// and Buyers, plus the exact report.json for traceability.
// Ported from TS-script_buscar/src/obsidian.ts (search reports only; pre-existing work).
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { publicLink } from '../clients/search/web-search.js';
import { checkReport } from './evidence.js';
import { hash, object, type Row } from './util.js';

function label(value: unknown): string {
  return String(value ?? 'Unknown')
    .replace(/[\r\n[\]|]/g, ' ')
    .slice(0, 160);
}

function noteName(prefix: string, id: unknown): string {
  const raw = String(id ?? 'unknown');
  const safe =
    raw
      .replace(/[^\p{L}\p{N} _-]/gu, '')
      .trim()
      .slice(0, 60) || 'unknown';
  return `${prefix} ${safe}-${hash(raw).slice(0, 10)}`;
}

function frontmatter(meta: Row): string {
  return `---\n${Object.entries(meta)
    .map(([k, v]) => `${k}: ${JSON.stringify(v ?? null)}`)
    .join('\n')}\n---\n\n`;
}

function blockquote(value: unknown): string {
  return String(value ?? '')
    .split(/\r?\n/)
    .map((line) => `> ${line}`)
    .join('\n');
}

function link(url: unknown): string {
  return `<${publicLink(url).replace(/>/g, '%3E').replace(/</g, '%3C')}>`;
}

/** Exports a search report into `vault/<Run …>/`; the report is checked again first. */
export function exportObsidian(input: unknown, vault: string) {
  const report = checkReport(object(input));
  const run = noteName(
    'Run',
    `${report.run_id ?? 'search'}-${report.as_of ?? 'current'}`,
  );
  const scopedName = (prefix: string, id: unknown) =>
    noteName(prefix, `${id}-${hash(run).slice(0, 10)}`);
  const root = join(vault, run);
  for (const folder of ['Signals', 'Sources', 'Buyers'])
    mkdirSync(join(root, folder), { recursive: true });
  const buyers = new Map<string, { buyer: string; links: string[] }>();
  const index: string[] = [];
  let count = 0;
  const save = (folder: string, title: string, meta: Row, body: string) => {
    writeFileSync(
      join(root, folder, `${title}.md`),
      frontmatter(meta) + body,
      'utf8',
    );
    count++;
  };
  const buyerNote = (buyer: unknown, signal: string): string => {
    const title = scopedName('Buyer', buyer);
    const note = buyers.get(title) ?? { buyer: label(buyer), links: [] };
    note.links.push(`[[${signal}]]`);
    buyers.set(title, note);
    return title;
  };

  const sourceNames = new Map<string, string>();
  const screening = new Map(
    (Array.isArray(report.screening) ? report.screening : []).map(
      (value: unknown) => {
        const s = object(value);
        return [String(s.id), s] as const;
      },
    ),
  );
  for (const s of report.sources as Row[]) {
    const title = scopedName('Source', s.id);
    sourceNames.set(String(s.id), title);
    const screen = screening.get(String(s.id));
    save(
      'Sources',
      title,
      {
        type: 'source',
        id: s.id,
        url: s.url,
        query: s.query,
        engine: s.engine,
        content_kind: s.content_kind,
        page_kind: s.page_kind,
        retrieved_at: s.retrieved_at,
        fetch_error: s.fetch_error,
        relevance: screen?.relevance,
        selected: screen?.selected,
      },
      `# ${label(s.title)}\n\nRun: [[${run}]]\n\n${link(s.url)}\n\n## Query\n\n${label(s.query)}\n\n## Snippet\n\n${blockquote(s.snippet)}\n\n## Source text\n\n${blockquote(s.text)}\n`,
    );
  }
  for (const f of report.findings as Row[]) {
    const title = scopedName('Signal', f.id);
    const buyer = buyerNote(f.buyer, title);
    const hypotheses = Array.isArray(f.purchase_hypotheses)
      ? f.purchase_hypotheses
          .map((value: unknown) => {
            const h = object(value);
            return `- [ ] ${label(h.item)}: ${label(h.reason)}`;
          })
          .join('\n')
      : '';
    save(
      'Signals',
      title,
      {
        type: 'signal',
        id: f.id,
        hypothesis_id: report.hypothesis_id,
        buyer: f.buyer,
        status: f.status,
        early_signal_type: f.early_signal_type,
        hypothesis_stance: f.hypothesis_stance,
        product_mentioned: f.product_mentioned,
        rejection: f.rejection,
        source_publication_date: f.source_publication_date,
        timing_anchor: f.timing_anchor,
        locator: f.locator,
        quote_found_in_material: f.quote_found_in_material,
        source_date_quote_found: f.source_date_quote_found,
        source_date_status: f.source_date_status,
        tender_date: null,
        lead_days: null,
      },
      `# ${title}\n\nBuyer: [[${buyer}]]\nSource: [[${sourceNames.get(String(f.id))}]]\nRun: [[${run}]]\n\nStatus: ${label(f.status)}\n\n${label(f.note)}\n\n## Signal\n\n${label(f.signal_summary)}\n\n## Hypothesis check\n\n${label(f.hypothesis_stance)}: ${label(f.stance_reason)}\n\n## Quote\n\n${blockquote(f.signal_quote)}\n\n## Date quote\n\n${blockquote(f.source_date_quote)}\n\n## Purchase hypotheses\n\n${hypotheses}\n`,
    );
    index.push(`- [[${title}]]: ${label(f.status)}`);
  }
  for (const [title, note] of buyers)
    save(
      'Buyers',
      title,
      { type: 'buyer', buyer: note.buyer },
      `# ${note.buyer}\n\n${note.links.map((l) => `- ${l}`).join('\n')}\n`,
    );
  save(
    '',
    run,
    {
      type: 'run',
      run_id: report.run_id,
      hypothesis_id: report.hypothesis_id,
      as_of: report.as_of,
      confirmed_cases: 0,
    },
    `# ${run}\n\n## Hypothesis\n\n${blockquote(report.hypothesis)}\n\nResearch leads need human review.\n\n## Signals\n\n${index.join('\n')}\n`,
  );
  // Keep the exact exported report beside the notes for traceability.
  writeFileSync(
    join(root, 'report.json'),
    `${JSON.stringify(report, null, 2)}\n`,
    'utf8',
  );
  return { folder: root, notes: count };
}
