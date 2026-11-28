import { ProductsQuerySchema, type ProductsResponse } from '@org/contracts';
import { type Router as ExpressRouter, Router } from 'express';
import { searchProducts } from '../products/catalog.js';

export const productsRouter: ExpressRouter = Router();

/** GET /api/products?q=medical&limit=20: autocomplete for the product field. */
productsRouter.get('/', (req, res) => {
  const query = ProductsQuerySchema.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.issues[0]?.message });
    return;
  }
  const body: ProductsResponse = {
    products: searchProducts(query.data.q, query.data.limit),
  };
  res.json(body);
});
