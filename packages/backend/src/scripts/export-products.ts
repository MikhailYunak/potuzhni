import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { Product } from '@org/contracts';
import { countCpvCodes } from '../dataset/cpv-counts.js';
import { workspaceRoot } from '../paths.js';

// Writes src/data/products.json, which GET /api/products searches: every CPV code in
// src/data/cpv-2008-en.json (the most used codes of the dataset), with its
// official English name and how many notices use it.
// Run: pnpm nx run backend:products

const VOCABULARY = path.resolve(
  import.meta.dirname,
  '../data/cpv-2008-en.json',
);
const OUTPUT = path.resolve(import.meta.dirname, '../data/products.json');

async function main(): Promise<void> {
  const { codes } = JSON.parse(await readFile(VOCABULARY, 'utf8')) as {
    codes: Record<string, string>;
  };

  const products: Product[] = [];
  for (const { id, count } of await countCpvCodes()) {
    const name = codes[id];
    if (name) products.push({ id, name, count });
  }
  const missing = Object.keys(codes).length - products.length;
  if (missing) {
    throw new Error(
      `${missing} vocabulary codes are not in the dataset; rebuild it with backend:cpv-vocabulary.`,
    );
  }

  await writeFile(OUTPUT, `${JSON.stringify(products, null, 2)}\n`);
  console.log(
    `Wrote ${products.length} products to ${path.relative(workspaceRoot, OUTPUT)}`,
  );
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
