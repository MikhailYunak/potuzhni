import { readFileSync } from 'node:fs';
import path from 'node:path';
import { type Product, ProductSchema } from '@org/contracts';
import { z } from 'zod';

/** Written by `pnpm nx run backend:products`. */
const PRODUCTS_FILE = path.resolve(
  import.meta.dirname,
  '../data/products.json',
);

// Most used first, so an empty search lists the popular products.
const products: Product[] = z
  .array(ProductSchema)
  .parse(JSON.parse(readFileSync(PRODUCTS_FILE, 'utf8')))
  .sort((a, b) => b.count - a.count || a.id.localeCompare(b.id));

/**
 * Products where every word of the query is in the name or starts the code
 * ("medical", "331", "33 furniture"), most used first.
 */
export function searchProducts(query: string, limit: number): Product[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return products
    .filter((product) => {
      const name = product.name.toLowerCase();
      return words.every(
        (word) => name.includes(word) || product.id.startsWith(word),
      );
    })
    .slice(0, limit);
}
