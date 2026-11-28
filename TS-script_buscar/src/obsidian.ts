import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { object, publicLink, type Row } from './notices.ts';
import { hash } from './rules.ts';
import { checkReport } from './evidence.ts';

function label(value: unknown): string {
  return String(value ?? 'Unknown')
    .replace(/[\r\n\[\]|]/g, ' ')
    .slice(0, 160);
}
function name(prefix: string, id: unknown): string {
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
export function exportObsidian(
  input: unknown,
  vault: string,
  reportId = 'report',
) {
  const initial = object(input);
  const isSearch =
    Array.isArray(initial.sources) && Array.isArray(initial.findings);
  const report = isSearch ? checkReport(initial) : initial;
  const run = name(
    'Run',
    `${report.run_id ?? reportId}-${report.as_of ?? 'current'}-${report.demo ? 'demo' : 'real'}`,
  );
  const scopedName = (prefix: string, id: unknown) =>
    name(prefix, `${id}-${hash(run).slice(0, 10)}`);
  const root = join(vault, run);
  for (const folder of ['Signals', 'Sources', 'Buyers'])
    mkdirSync(join(root, folder), { recursive: true });
  const notes = new Map<string, { buyer: string; links: string[] }>();
  let count = 0;
  const index: string[] = [];
  const save = (folder: string, title: string, meta: Row, body: string) => {
    writeFileSync(
      join(root, folder, `${title}.md`),
      frontmatter(meta) + body,
      'utf8',
    );
    count++;
  };
  function buyerNote(id: unknown, buyer: unknown, signal: string): string {
    const title = scopedName('Buyer', id);
    if (!notes.has(title)) notes.set(title, { buyer: label(buyer), links: [] });
    notes.get(title)!.links.push(`[[${signal}]]`);
    return title;
  }
  if (isSearch) {
    const sourceNames = new Map<string, string>();
    const sources = report.sources as Row[];
    const screening = new Map(
      (Array.isArray(report.screening) ? report.screening : []).map((v) => {
        const s = object(v);
        return [String(s.id), s] as const;
      }),
    );
    for (const s of sources) {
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
          retrieved_at: s.retrieved_at,
          fetch_error: s.fetch_error,
          relevance: screen?.relevance,
          selected: screen?.selected,
        },
        `# ${label(s.title)}\n\nRun: [[${run}]]\n\n${link(s.url)}\n\n## Query\n\n${label(s.query)}\n\n## Snippet\n\n${blockquote(s.snippet)}\n\n## Source text\n\n${blockquote(s.text)}\n`,
      );
    }
    for (const f of report.findings as Row[]) {
      const title = scopedName('Signal', f.id),
        buyer = buyerNote(f.buyer, f.buyer, title);
      const hypotheses = Array.isArray(f.purchase_hypotheses)
        ? f.purchase_hypotheses
            .map((v) => {
              const h = object(v);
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
          buyer: f.buyer,
          status: f.status,
          source_publication_date: f.source_publication_date,
          quote_found_in_material: f.quote_found_in_material,
          source_date_quote_found: f.source_date_quote_found,
          source_date_status: f.source_date_status,
          tender_date: null,
          lead_days: null,
        },
        `# ${title}\n\nBuyer: [[${buyer}]]\nSource: [[${sourceNames.get(String(f.id))}]]\nRun: [[${run}]]\n\nStatus: ${label(f.status)}\n\n${label(f.note)}\n\n## Signal\n\n${label(f.signal_summary)}\n\n## Quote\n\n${blockquote(f.signal_quote)}\n\n## Date quote\n\n${blockquote(f.source_date_quote)}\n\n## Purchase hypotheses\n\n${hypotheses}\n`,
      );
      index.push(`- [[${title}]]: ${label(f.status)}`);
    }
  } else {
    if (!Array.isArray(report.cases))
      throw new Error('A rule report needs cases');
    const sourceNotes = new Set<string>();
    for (const value of report.cases) {
      const c = object(value),
        title = scopedName('Signal', c.id),
        buyer = buyerNote(`${c.country}:${c.buyer_id}`, c.buyer, title);
      const source = scopedName('Source', c.signal_notice);
      if (!sourceNotes.has(source)) {
        save(
          'Sources',
          source,
          {
            type: 'source',
            date: c.signal_date,
            url: c.signal_url,
            demo: report.demo,
          },
          `# ${source}\n\n${link(c.signal_url)}\n\nPublication date: ${label(c.signal_date)}\n\n${blockquote(c.evidence)}\n`,
        );
        sourceNotes.add(source);
      }
      const tender = c.tender_url ? link(c.tender_url) : 'Not found';
      save(
        'Signals',
        title,
        { ...c, type: 'signal' },
        `# ${title}\n\nBuyer: [[${buyer}]]\nSource: [[${source}]]\nRun: [[${run}]]\n\nRule: ${label(c.rule)} v${label(c.rule_version)}\nStatus: ${label(c.status)}\nCPV: ${label((c.cpv_codes as string[]).join(', '))}\n\n${label(c.reason)}\n\n## Dates\n\nSignal: ${label(c.signal_date)}\nTender: ${label(c.tender_date)}\nLead days: ${label(c.lead_days)}\n\nTender source: ${tender}\n\n## Evidence\n\n${blockquote(c.evidence)}\n\n## Supplier action\n\n${label(c.supplier_action)}\n`,
      );
      index.push(`- [[${title}]]: ${label(c.rule)}, ${label(c.status)}`);
    }
  }
  for (const [title, buyer] of notes)
    save(
      'Buyers',
      title,
      { type: 'buyer', buyer: buyer.buyer },
      `# ${buyer.buyer}\n\n${buyer.links.map((l) => `- ${l}`).join('\n')}\n`,
    );
  save(
    '',
    run,
    {
      type: 'run',
      as_of: report.as_of,
      demo: report.demo ?? false,
      confirmed_cases: report.confirmed_pairs ?? report.confirmed_cases ?? 0,
    },
    `# ${run}\n\n${label(report.note ?? 'Research leads need human review.')}\n\n## Signals\n\n${index.join('\n')}\n`,
  );
  // Keep the exact exported report beside the notes for traceability.
  writeFileSync(
    join(root, 'report.json'),
    JSON.stringify(report, null, 2) + '\n',
    'utf8',
  );
  return { folder: root, notes: count };
}
