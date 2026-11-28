import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { normalize, day, type KeyedNotice } from './notices.ts';
import { candidates, hash, ruleOptions, type RuleOptions } from './rules.ts';

// Python uses compact JSON for notice IDs.
export const noticeKey = (source: string, ref: string, demo: boolean): string =>
  hash(JSON.stringify([source, ref, demo]));
export function writeJson(path: string, value: unknown): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
}
export class Viran {
  db: DatabaseSync;
  constructor(dataDir: string) {
    mkdirSync(dataDir, { recursive: true });
    this.db = new DatabaseSync(join(dataDir, 'viran.sqlite'));
    this.db.exec(`PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;
      CREATE TABLE IF NOT EXISTS notices(id TEXT PRIMARY KEY, payload TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS reviews(case_id TEXT PRIMARY KEY, verdict TEXT NOT NULL, note TEXT NOT NULL, reviewed_at TEXT NOT NULL);`);
  }
  close(): void {
    this.db.close();
  }
  ingest(input: unknown[]) {
    const rows = input.map(normalize);
    let inserted = 0;
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const find = this.db.prepare('SELECT payload FROM notices WHERE id=?');
      const insert = this.db.prepare('INSERT INTO notices VALUES(?,?)');
      for (const row of rows) {
        const key = noticeKey(row.source, row.notice_ref, row.demo);
        const payload = JSON.stringify(row);
        const old = find.get(key);
        if (old) {
          if (old.payload !== payload)
            throw new Error('A notice changed. Use a new notice_ref');
        } else {
          insert.run(key, payload);
          inserted++;
        }
      }
      this.db.exec('COMMIT');
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
    return { new_notices: inserted, duplicates: rows.length - inserted };
  }
  notices(demo = false, asOf?: string): KeyedNotice[] {
    if (asOf) asOf = day(asOf);
    return this.db
      .prepare('SELECT id,payload FROM notices ORDER BY id')
      .all()
      .map((r) => ({
        ...normalize(JSON.parse(r.payload as string)),
        _key: r.id as string,
      }))
      .filter((r) => r.demo === demo && (!asOf || r.published_at <= asOf));
  }
  report(demo = false, asOf?: string, options: Partial<RuleOptions> = {}) {
    if (asOf) asOf = day(asOf);
    const notices = this.notices(demo, asOf);
    const cases = candidates(notices, options);
    if (!asOf) {
      const reviews = new Map(
        this.db
          .prepare('SELECT * FROM reviews')
          .all()
          .map((r) => [r.case_id, r]),
      );
      for (const item of cases) {
        const review = reviews.get(item.id);
        if (review) {
          item.status = review.verdict as string;
          item.review = review as unknown as NonNullable<typeof item.review>;
        }
      }
    }
    const signals = new Set(cases.map((c) => c.signal_notice));
    const matched = new Set(
      cases.filter((c) => c.tender_date).map((c) => c.signal_notice),
    );
    return {
      demo,
      as_of: asOf ?? null,
      rule_options: ruleOptions(options),
      notices: notices.length,
      signals: signals.size,
      signals_with_candidates: matched.size,
      unmatched_signals: signals.size - matched.size,
      rule_hits: cases.length,
      candidate_pairs: cases.filter((c) => c.tender_date).length,
      unique_candidate_pairs: new Set(
        cases
          .filter((c) => c.tender_date)
          .map((c) => JSON.stringify([c.signal_notice, c.tender_notice])),
      ).size,
      confirmed_pairs: cases.filter((c) => c.status === 'confirmed').length,
      rejected_pairs: cases.filter((c) => c.status === 'rejected').length,
      note: 'Candidate matches are not proof. Historical reports omit all reviews. Replay uses publication dates, not discovery dates.',
      cases,
    };
  }
  review(
    id: string,
    verdict: string,
    note: string,
    demo = false,
    options: Partial<RuleOptions> = {},
  ) {
    if (!['confirmed', 'rejected'].includes(verdict) || !note.trim())
      throw new Error('A review needs a verdict and note');
    const item = this.report(demo, undefined, options).cases.find(
      (c) => c.id === id,
    );
    if (!item?.tender_date)
      throw new Error('Review a case with a candidate tender');
    this.db
      .prepare(`INSERT INTO reviews VALUES(?,?,?,?) ON CONFLICT(case_id) DO UPDATE SET
      verdict=excluded.verdict,note=excluded.note,reviewed_at=excluded.reviewed_at`)
      .run(id, verdict, note.trim(), new Date().toISOString());
    return { case_id: id, status: verdict };
  }
}
