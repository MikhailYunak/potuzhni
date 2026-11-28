import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { DuckDBInstance } from '@duckdb/node-api';
import { parquetDir, workspaceRoot } from '../paths.js';

// Writes the product list for the frontend's select: every CPV code used in the
// dataset (notice and lot level), with its official English name and how many
// notices use it. Run: pnpm nx run backend:products
//
// The dataset writes codes as "33100000", "33100000-1" (with the check digit)
// or, rarely, as a bare division like "33". All become the 8-digit form.

const VOCABULARY = path.resolve(
  import.meta.dirname,
  '../data/cpv-2008-en.json',
);
const OUTPUT = path.join(
  workspaceRoot,
  'packages/frontend/src/data/products.json',
);

interface Product {
  /** 8-digit CPV code. */
  id: string;
  /** Official English name (CPV 2008). */
  name: string;
  /** Notices in the dataset that use this code. */
  count: number;
}

const sqlString = (value: string) => `'${value.replaceAll("'", "''")}'`;

async function main(): Promise<void> {
  const vocabulary = JSON.parse(await readFile(VOCABULARY, 'utf8')) as {
    codes: Record<string, string>;
  };
  const notices = sqlString(path.join(parquetDir, 'notices.parquet'));

  const instance = await DuckDBInstance.create(':memory:');
  const connection = await instance.connect();
  const reader = await connection.runAndReadAll(`
    WITH raw AS (
      SELECT notice_ref, unnest(cpv_codes) AS code FROM read_parquet(${notices})
      UNION ALL
      SELECT notice_ref, unnest(lot.cpv_codes) AS code
      FROM (SELECT notice_ref, unnest(lots) AS lot FROM read_parquet(${notices}))
    ),
    normalized AS (
      SELECT notice_ref, rpad(regexp_extract(code, '^([0-9]{2,8})', 1), 8, '0') AS id
      FROM raw
      WHERE regexp_matches(code, '^[0-9]{2,8}(-[0-9])?$')
    )
    SELECT id, count(DISTINCT notice_ref)::INTEGER AS count
    FROM normalized
    GROUP BY id
    ORDER BY id
  `);
  const rows = reader.getRowObjects() as { id: string; count: number }[];
  connection.closeSync();
  instance.closeSync();

  const products: Product[] = [];
  const unknown: string[] = [];
  for (const { id, count } of rows) {
    const name = vocabulary.codes[id];
    if (name) products.push({ id, name, count });
    else unknown.push(id);
  }

  await writeFile(OUTPUT, `${JSON.stringify(products, null, 2)}\n`);
  console.log(
    `Wrote ${products.length} products to ${path.relative(workspaceRoot, OUTPUT)}`,
  );
  if (unknown.length) {
    console.log(
      `Skipped ${unknown.length} codes that are not in CPV 2008: ${unknown.slice(0, 10).join(', ')}${unknown.length > 10 ? ', …' : ''}`,
    );
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
