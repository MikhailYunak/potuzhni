import { z } from 'zod';

// `GET /api/products`: autocomplete for the product field of the search form,
// over the CPV codes the dataset uses most.

/** A product: a CPV code with its official name. */
export const ProductSchema = z.object({
  /** 8-digit CPV code. */
  id: z.string().regex(/^\d{8}$/, 'A CPV code has 8 digits'),
  /** Official English name (CPV 2008). */
  name: z.string().min(1),
  /** Notices in the dataset that use this code. */
  count: z.number().int().nonnegative(),
});
export type Product = z.infer<typeof ProductSchema>;

/** Query of `GET /api/products`. An empty `q` lists the most used products. */
export const ProductsQuerySchema = z.object({
  q: z.string().trim().max(100).default(''),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
export type ProductsQuery = z.infer<typeof ProductsQuerySchema>;

/** `GET /api/products` response, most used first. */
export const ProductsResponseSchema = z.object({
  products: z.array(ProductSchema),
});
export type ProductsResponse = z.infer<typeof ProductsResponseSchema>;
