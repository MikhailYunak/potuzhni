import {
  existsSync,
  mkdirSync,
  writeFileSync,
  createWriteStream,
  renameSync,
  rmSync,
} from 'node:fs';
import { join, dirname } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { Readable } from 'node:stream';
import { DuckDBInstance } from '@duckdb/node-api';
import {
  addDays,
  day,
  normalize,
  object,
  type Row,
  type Notice,
} from './notices.ts';

const DIRECT_AWARD =
  /voluntary ex.ante|\bVEAT\b|direct award|suorahankin|direktupphandl|negotiated without|neg-wo-call|without prior publication|ohne vorherige/i;
const COLUMNS = [
  'tender_id',
  'notice_ref',
  'url',
  'notice_type',
  'published_at',
  'source',
  'country',
  'title',
  'buyer_name',
  'buyer_id',
  'procedure_type',
  'cpv_codes',
  'lots',
  'awards',
  'value',
  'currency',
];
const array = (value: unknown): Row[] =>
  value == null
    ? []
    : Array.isArray(value)
      ? value.map(object)
      : (() => {
          throw new Error('Invalid nested records');
        })();
function isoDay(value: unknown): string | null {
  if (value == null || value === '') return null;
  // DuckDB JSON timestamps use a space; retain the source calendar day.
  if (
    typeof value !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}(?:[ T].*)?$/.test(value)
  )
    throw new Error('Invalid dataset date');
  return day(value.slice(0, 10));
}
export function cpvList(...values: unknown[]): string[] {
  return [
    ...new Set(
      values.flatMap((v) =>
        (Array.isArray(v) ? v : [v]).flatMap((code) => {
          const match =
            typeof code === 'string'
              ? /^\d{8}(?:-\d)?$/.exec(code.trim())
              : null;
          return match ? [match[0].slice(0, 8)] : [];
        }),
      ),
    ),
  ].sort();
}
function money(value: unknown): number | null {
  if (value == null) return null;
  const amount =
    typeof value === 'string' && /^\d+(?:\.\d+)?$/.test(value)
      ? Number(value)
      : value;
  if (
    typeof amount !== 'number' ||
    !Number.isFinite(amount) ||
    amount < 0 ||
    amount > Number.MAX_SAFE_INTEGER
  )
    return null;
  return amount;
}
function bidCount(values: unknown[]): number | null {
  const raw = values.filter((v) => v != null);
  if (!raw.length) return null;
  const parsed = raw.map(money);
  if (parsed.some((v) => v === null || !Number.isSafeInteger(v))) return null;
  const unique = [...new Set(parsed)];
  return unique.length === 1 ? unique[0] : null;
}
export function lotEnd(lot: Row): [string | null, string] {
  const ref = lot.lot_ref ?? '?';
  const end = isoDay(lot.contract_end);
  if (end) return [end, `Dataset field lots[${ref}].contract_end = ${end}.`];
  const start = isoDay(lot.contract_start);
  const count = money(lot.contract_duration_days);
  if (start && count !== null && count > 0) {
    const computed = addDays(start, Math.trunc(count));
    return [
      computed,
      `Computed from dataset fields lots[${ref}]: contract_start ${start} + contract_duration_days ${Math.trunc(count)} = ${computed}.`,
    ];
  }
  return [null, ''];
}
export function convert(input: unknown): Notice[] {
  const row = object(input);
  if (!row.buyer_id) throw new Error('no_buyer_id');
  if (typeof row.notice_ref !== 'string' || !row.notice_ref.trim())
    throw new Error('Invalid notice reference');
  const published = isoDay(row.published_at);
  if (!published) throw new Error('no_published_at');
  const base: Row = Object.fromEntries(
    COLUMNS.slice(0, 11).map((k) => [k, row[k]]),
  );
  base.title = typeof row.title === 'string' ? row.title.slice(0, 500) : '';
  base.published_at = published;
  const lots = array(row.lots),
    awards = array(row.awards);
  if (row.notice_type === 'prior_info') {
    const match = DIRECT_AWARD.exec(
      `${row.title ?? ''} ${row.procedure_type ?? ''}`,
    );
    base.prior_info_kind = match ? 'direct_award' : 'unknown';
    base.prior_info_evidence = match
      ? `Direct-award marker "${match[0]}" in title or procedure type.`
      : '';
  }
  if (row.notice_type === 'award' && lots.length) {
    const out: Notice[] = [];
    for (const [index, lot] of lots.entries()) {
      const cpvs = cpvList(lot.cpv_codes);
      const codes = cpvs.length ? cpvs : cpvList(row.cpv_codes);
      if (!codes.length) continue;
      // Missing lot refs cannot safely link a bid count to this lot.
      const linkedAwards =
        lot.lot_ref == null
          ? []
          : awards.filter((a) => a.lot_ref === lot.lot_ref);
      const bids = bidCount(linkedAwards.map((a) => a.tenders_received));
      const [end, evidence] = lotEnd(lot);
      // Do not use a whole framework value as a lot value.
      const value = money(lot.value);
      out.push(
        normalize({
          ...base,
          notice_ref: `${row.notice_ref}#lot=${lot.lot_ref ?? index}`,
          cpv_codes: codes,
          contract_end: end && end > published ? end : null,
          end_date_evidence:
            end && end > published
              ? `${evidence} Notice ${row.notice_ref}.`
              : '',
          tenders_received: bids,
          value,
          currency: lot.currency ?? row.currency ?? null,
          value_evidence:
            value === null
              ? ''
              : `Dataset field lots[${lot.lot_ref ?? index}].value = ${value}.`,
        }),
      );
    }
    if (!out.length) throw new Error('no_cpv');
    if (new Set(out.map((n) => n.notice_ref)).size !== out.length)
      throw new Error('Duplicate lot reference');
    return out;
  }
  const codes = cpvList(row.cpv_codes, ...lots.map((l) => l.cpv_codes));
  if (!codes.length) throw new Error('no_cpv');
  // Without lots, only accept a single clear procedure bid count.
  const bids =
    awards.length === 1
      ? bidCount(awards.map((a) => a.tenders_received))
      : null;
  return [
    normalize({
      ...base,
      cpv_codes: codes,
      tenders_received: row.notice_type === 'award' ? bids : null,
      value: money(row.value),
      currency: row.currency ?? null,
      value_evidence:
        money(row.value) === null
          ? ''
          : `Dataset field value = ${row.value}. This may be a framework ceiling.`,
    }),
  ];
}
export async function loadDataset(folder: string, limit?: number) {
  if (limit !== undefined && (!Number.isSafeInteger(limit) || limit <= 0))
    throw new Error('Invalid dataset limit');
  const path = [
    join(folder, 'data', 'notices.parquet'),
    join(folder, 'notices.parquet'),
  ].find(existsSync);
  if (!path) throw new Error('Dataset file not found');
  const instance = await DuckDBInstance.create(':memory:');
  const connection = await instance.connect();
  try {
    const schema = await connection.runAndReadAll(
      'DESCRIBE SELECT * FROM read_parquet($path)',
      { path },
    );
    const available = new Set(
      schema.getRowObjectsJson().map((r) => r.column_name),
    );
    if (!available.has('published_at') || !available.has('notice_ref'))
      throw new Error('Missing dataset columns');
    const columns = COLUMNS.filter((c) => available.has(c));
    const reader = await connection.runAndReadAll(
      `SELECT ${columns.join(', ')} FROM read_parquet($path) ORDER BY published_at, notice_ref${limit ? ` LIMIT ${limit}` : ''}`,
      { path },
    );
    const rows = reader.getRowObjectsJson();
    const notices: Notice[] = [];
    const skipped: Record<string, number> = {},
      types: Record<string, number> = {},
      kinds: Record<string, number> = {};
    for (const row of rows) {
      try {
        const records = convert(row);
        notices.push(...records);
        for (const record of records) {
          types[record.notice_type] = (types[record.notice_type] ?? 0) + 1;
          if (record.notice_type === 'prior_info')
            kinds[record.prior_info_kind] =
              (kinds[record.prior_info_kind] ?? 0) + 1;
        }
      } catch (error) {
        // Save only our fixed error codes, never source data.
        const message = error instanceof Error ? error.message : '';
        const reason = ['no_buyer_id', 'no_published_at', 'no_cpv'].includes(
          message,
        )
          ? message
          : 'invalid_notice';
        skipped[reason] = (skipped[reason] ?? 0) + 1;
      }
    }
    return {
      notices,
      summary: {
        dataset_rows: rows.length,
        notice_records: notices.length,
        records_by_type: types,
        skipped_rows: skipped,
        award_records_with_contract_end: notices.filter(
          (n) => n.notice_type === 'award' && n.contract_end,
        ).length,
        single_bid_award_records: notices.filter(
          (n) => n.notice_type === 'award' && n.tenders_received === 1,
        ).length,
        prior_info_by_kind: kinds,
      },
    };
  } finally {
    connection.closeSync();
    instance.closeSync();
  }
}
export function writeJsonl(path: string, notices: Notice[]): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(
    path,
    notices.map((n) => JSON.stringify(n)).join('\n') +
      (notices.length ? '\n' : ''),
    'utf8',
  );
}

export async function downloadDataset(folder: string, documents = false) {
  const files = [
    'notices.parquet',
    ...(documents ? ['documents.parquet'] : []),
  ];
  const result = [];
  for (const file of files) {
    const target = join(folder, 'data', file);
    if (existsSync(target)) {
      result.push({ file, status: 'cached' });
      continue;
    }
    mkdirSync(dirname(target), { recursive: true });
    const temporary = `${target}.${process.pid}.part`;
    try {
      const response = await fetch(
        `https://huggingface.co/datasets/viran-ai/win-before-the-tender-drops/resolve/main/data/${file}`,
        {
          headers: process.env.HF_TOKEN
            ? { Authorization: `Bearer ${process.env.HF_TOKEN}` }
            : {},
          signal: AbortSignal.timeout(600000),
        },
      );
      if (!response.ok || !response.body) {
        await response.body?.cancel();
        throw new Error('Dataset access failed');
      }
      await pipeline(
        Readable.fromWeb(
          response.body as import('node:stream/web').ReadableStream,
        ),
        createWriteStream(temporary, { flags: 'wx' }),
      );
      // Reject an HTML login page or an incomplete response before caching.
      const { openSync, readSync, closeSync, statSync } = await import(
        'node:fs'
      );
      const fd = openSync(temporary, 'r');
      try {
        const size = statSync(temporary).size;
        const head = Buffer.alloc(4),
          tail = Buffer.alloc(4);
        readSync(fd, head, 0, 4, 0);
        readSync(fd, tail, 0, 4, Math.max(0, size - 4));
        if (
          size < 12 ||
          head.toString() !== 'PAR1' ||
          tail.toString() !== 'PAR1'
        )
          throw new Error('Invalid Parquet download');
      } finally {
        closeSync(fd);
      }
      renameSync(temporary, target);
      result.push({ file, status: 'downloaded' });
    } catch {
      rmSync(temporary, { force: true });
      throw new Error(
        'Download failed. Accept dataset terms and set HF_TOKEN in your process environment. No token is logged.',
      );
    }
  }
  return { files: result };
}
