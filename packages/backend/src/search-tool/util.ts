// Small helpers of the search tool. Ported from TS-script_buscar/src/notices.ts,
// rules.ts and service.ts (pre-existing work).
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import path from 'node:path';

export type Row = Record<string, unknown>;

export function object(value: unknown): Row {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error('Expected an object');
  return value as Row;
}

/** A valid calendar day `YYYY-MM-DD` taken from an ISO date or timestamp. */
export function day(value: unknown): string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}(?:T.*)?$/.test(value))
    throw new Error('Use an ISO date');
  const stamp = value.slice(0, 10);
  if (stamp.startsWith('0000-')) throw new Error('Invalid year');
  const parsed = new Date(`${stamp}T00:00:00Z`);
  if (
    !Number.isFinite(parsed.getTime()) ||
    parsed.toISOString().slice(0, 10) !== stamp
  )
    throw new Error('Invalid date');
  return stamp;
}

/** Today in Helsinki, the hackathon's reference time zone. */
export function todayHelsinki(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Helsinki',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export const hash = (value: string): string =>
  createHash('sha256').update(value).digest('hex');

export function readJson(file: string): unknown {
  return JSON.parse(readFileSync(file, 'utf8')) as unknown;
}

/** Atomic JSON write: a crash never leaves a half-written file. */
export function writeJson(file: string, value: unknown): void {
  mkdirSync(path.dirname(file), { recursive: true });
  const temp = `${file}.${process.pid}.tmp`;
  writeFileSync(temp, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
  renameSync(temp, file);
}
