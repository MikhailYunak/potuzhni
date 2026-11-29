import { type Product, ProductsResponseSchema } from '@org/contracts';
import { useEffect, useState } from 'react';

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

/** Autocomplete for the product field: `GET /api/products`. */
export async function searchProducts(
  query: string,
  signal?: AbortSignal,
): Promise<Product[]> {
  // The whole catalogue (100 codes), so the form can keep the chosen sphere's.
  const params = new URLSearchParams({ q: query, limit: '100' });
  const res = await fetch(`${API_URL}/api/products?${params}`, { signal });
  if (!res.ok) throw new Error(`Products: HTTP ${res.status}`);
  return ProductsResponseSchema.parse(await res.json()).products;
}

export interface ProductSearch {
  products: Product[];
  loading: boolean;
  /** True when the last search failed; typing your own product still works. */
  failed: boolean;
}

/** Searches products as the user types, 200 ms after the last key. */
export function useProductSearch(search: string): ProductSearch {
  const [state, setState] = useState<ProductSearch>({
    products: [],
    loading: true,
    failed: false,
  });

  useEffect(() => {
    const controller = new AbortController();
    setState((s) => ({ ...s, loading: true }));
    const timer = setTimeout(() => {
      searchProducts(search.trim(), controller.signal)
        .then((products) =>
          setState({ products, loading: false, failed: false }),
        )
        .catch(() => {
          if (!controller.signal.aborted) {
            setState({ products: [], loading: false, failed: true });
          }
        });
    }, 200);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [search]);

  return state;
}
