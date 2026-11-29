import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { DuckDBInstance } from '@duckdb/node-api';
import { onlyCountries, type RunInput, RunReportSchema } from '@org/contracts';
import { config } from '../config/config.js';
import { MILESTONES, type MilestoneKind } from '../config/milestones.js';
import { parquetDir } from '../paths.js';
import { daysBetween } from './util.js';

// Historical X → Y delays, from information published before C only:
// - the casebook: our own validated cases (a signal X and the real tender Y it
//   led to) whose Y was published before C, by kind of event;
// - for published procurement plans: prior information notice → call for
//   competition in the dataset, before C.
// The Forecaster uses them when there are at least `minSample` cases, and
// falls back to the expert milestone table otherwise.

export interface HistoricalDelay {
  medianDays: number;
  /** Half the interquartile range, at least 30 days. */
  spreadDays: number;
  sample: number;
  /** Where the cases come from, in words. */
  source: string;
}

function quantile(sorted: number[], q: number): number {
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  const a = sorted[lo] ?? 0;
  const b = sorted[hi] ?? a;
  return a + (b - a) * (pos - lo);
}

function summarize(delays: number[], source: string): HistoricalDelay | null {
  if (delays.length < config.policy.minSample) return null;
  const sorted = [...delays].sort((a, b) => a - b);
  return {
    medianDays: Math.round(quantile(sorted, 0.5)),
    spreadDays: Math.max(
      30,
      Math.round((quantile(sorted, 0.75) - quantile(sorted, 0.25)) / 2),
    ),
    sample: sorted.length,
    source,
  };
}

/** The kind of an older forecast, from the milestone label its `why` starts with. */
function kindFromWhy(why: string): MilestoneKind | null {
  for (const [kind, m] of Object.entries(MILESTONES)) {
    if (why.startsWith(`${m.label}:`)) return kind as MilestoneKind;
  }
  return null;
}

interface Case {
  kind: string;
  delay: number;
  y: string;
  key: string;
}

/** Every validated case in the saved runs (hit, early or late). */
async function loadCasebook(): Promise<Case[]> {
  let files: string[];
  try {
    files = (await readdir(config.paths.runsDir)).filter((f) =>
      f.endsWith('.json'),
    );
  } catch {
    return [];
  }
  const cases = new Map<string, Case>();
  for (const file of files) {
    try {
      const report = RunReportSchema.parse(
        JSON.parse(
          await readFile(path.join(config.paths.runsDir, file), 'utf8'),
        ),
      );
      const forecasts = new Map(report.forecasts.map((f) => [f.id, f]));
      for (const v of report.validations) {
        const f = forecasts.get(v.forecastId);
        if (!f || !v.notice || !['hit', 'early', 'late'].includes(v.verdict)) {
          continue;
        }
        const kind =
          f.kind !== 'other' ? f.kind : (kindFromWhy(f.why) ?? 'other');
        const delay = daysBetween(f.signalDate, v.notice.date);
        if (delay <= 0) continue;
        // One case per real tender, however many runs found it.
        cases.set(v.notice.id, {
          kind,
          delay,
          y: v.notice.date,
          key: v.notice.id,
        });
      }
    } catch {
      // A run file from an older contract: skip it.
    }
  }
  return [...cases.values()];
}

const sqlString = (value: string) => `'${value.replaceAll("'", "''")}'`;

/** Days from a prior information notice to the first call of the same procedure. */
async function pinToCallDelays(
  before: string,
  countries: string[] | null,
): Promise<number[]> {
  const notices = sqlString(path.join(parquetDir, 'notices.parquet'));
  const instance = await DuckDBInstance.create(':memory:');
  const connection = await instance.connect();
  try {
    const reader = await connection.runAndReadAll(`
      WITH n AS (
        SELECT tender_id::VARCHAR AS t, notice_type AS nt,
               published_at::DATE AS d, country
        FROM read_parquet(${notices})
        WHERE tender_id IS NOT NULL AND published_at::DATE < DATE ${sqlString(before)}
      ),
      p AS (SELECT t, min(d) AS pd, any_value(country) AS country FROM n WHERE nt = 'prior_info' GROUP BY t),
      k AS (SELECT t, min(d) AS cd FROM n WHERE nt = 'competition' GROUP BY t)
      SELECT date_diff('day', pd, cd)::INTEGER AS lag
      FROM p JOIN k USING (t)
      -- A call within two weeks of its prior notice is usually the same
      -- publication twice, not a planning lead time.
      WHERE cd >= pd + INTERVAL 14 DAY
      ${countries?.length ? `AND country IN (${countries.map(sqlString).join(', ')})` : ''}
    `);
    return reader.getRowsJson().map((row) => Number(row[0]));
  } finally {
    connection.closeSync();
    instance.closeSync();
  }
}

/** The historical delay for a kind of event X, or null when cases are too few. */
export async function historicalDelay(
  kind: MilestoneKind,
  input: RunInput,
): Promise<HistoricalDelay | null> {
  const C = input.asOf;
  const cases = (await loadCasebook()).filter(
    (c) => c.kind === kind && c.y < C,
  );
  const fromCases = summarize(
    cases.map((c) => c.delay),
    `${cases.length} validated POTUZHNI cases with Y before C`,
  );
  if (fromCases) return fromCases;

  if (kind === 'plan_published') {
    const local = onlyCountries(input)
      ? await pinToCallDelays(C, input.countries)
      : [];
    const fromLocal = summarize(
      local,
      `${local.length} dataset procedures (PIN → call) before C in ${input.countries.join(', ')}`,
    );
    if (fromLocal) return fromLocal;
    const all = await pinToCallDelays(C, null);
    return summarize(
      all,
      `${all.length} dataset procedures (PIN → call) before C`,
    );
  }
  return null;
}
