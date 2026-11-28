// Smoke test for the Viran dataset reader: runs each read function once and
// prints a short result, so you can see the data and check nothing is broken.
//   pnpm nx run backend:viran-try
import {
  findExpiringContracts,
  findSingleBidAwards,
  getDocumentText,
  getOverview,
  getTender,
  runReadOnlySql,
  searchDocuments,
  searchNotices,
} from '../db/viran-reader.js';

const short = (value: unknown, max = 90) => {
  const text = typeof value === 'string' ? value : JSON.stringify(value);
  return text && text.length > max ? `${text.slice(0, max)}…` : text;
};

async function step(name: string, run: () => Promise<unknown>) {
  const started = Date.now();
  try {
    const result = await run();
    console.log(`\n=== ${name} (${Date.now() - started} ms)`);
    if (Array.isArray(result)) {
      console.table(
        result.map((row) =>
          Object.fromEntries(
            Object.entries(row).map(([k, v]) => [k, short(v, 60)]),
          ),
        ),
      );
    } else {
      console.dir(result, {
        depth: 2,
        maxArrayLength: 8,
        maxStringLength: 120,
      });
    }
    return result;
  } catch (error) {
    console.log(`\n=== ${name} FAILED: ${(error as Error).message}`);
    return undefined;
  }
}

await step('overview', getOverview);

const pins = (await step('prior-info notices, Finland, newest 5', () =>
  searchNotices({ noticeType: 'prior_info', country: 'FI', limit: 5 }),
)) as Record<string, unknown>[] | undefined;

await step('notices matching "university" (5)', () =>
  searchNotices({ q: 'university', limit: 5 }),
);

if (pins?.[0]) {
  await step(`tender ${pins[0].tender_id}`, () =>
    getTender(String(pins[0].tender_id)),
  );
}

await step('contracts ending in the next 6 months, single bid only (10)', () =>
  findExpiringContracts({
    to: new Date(Date.now() + 182 * 864e5).toISOString().slice(0, 10),
    singleBidOnly: true,
    limit: 10,
  }),
);

await step('single-bid awards, medical equipment CPV 33, Poland (5)', () =>
  findSingleBidAwards({ country: 'PL', cpvPrefix: '33', limit: 5 }),
);

const docs = (await step('documents mentioning "phase 2" (5)', () =>
  searchDocuments({ q: 'phase 2', limit: 5 }),
)) as Record<string, unknown>[] | undefined;

if (docs?.[0]) {
  await step(`document ${docs[0].document_id}, first 300 chars`, () =>
    getDocumentText(Number(docs[0].document_id), 0, 300),
  );
}

await step('raw SQL: single-bid share by country', () =>
  runReadOnlySql(`
    SELECT country, count(tenders_received) AS with_bids,
           round(100.0 * avg((tenders_received = 1)::INT), 1) AS single_bid_pct
    FROM awards WHERE tenders_received IS NOT NULL
    GROUP BY 1 HAVING count(tenders_received) >= 200 ORDER BY 3 DESC`),
);

// These must be refused.
await step('guard: non-SELECT is refused', () =>
  runReadOnlySql('DROP VIEW notices'),
);
await step('guard: two statements are refused', () =>
  runReadOnlySql('SELECT 1; SELECT 2'),
);
await step('guard: files outside the dataset folder are refused', () =>
  runReadOnlySql(`SELECT * FROM read_text('C:/Windows/win.ini')`),
);
