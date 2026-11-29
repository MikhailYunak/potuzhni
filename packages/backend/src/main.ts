#!/usr/bin/env node
// @nx-target-name: serve
import './config/env.js';
import cors from 'cors';
import express from 'express';
import { analysisRouter } from './routes/analysis.js';
import { favoritesRouter } from './routes/favorites.js';
import { productsRouter } from './routes/products.js';
import { runsRouter } from './routes/runs.js';

const host = process.env.HOST ?? 'localhost';
const port = process.env.PORT ? Number(process.env.PORT) : 3000;

const app = express();
app.use(cors());
app.use(express.json());

app.get('/', (_req, res) => {
  res.json({ message: 'POTUZHNI API' });
});
app.use('/api/products', productsRouter);
app.use('/api/runs', runsRouter);
app.use('/api/favorites', favoritesRouter);
app.use('/api/analysis', analysisRouter);

const server = app.listen(port, host, (error?: Error) => {
  if (error) throw error;
  console.log(`[ ready ] http://${host}:${port}`);
});

process.on('SIGTERM', () => {
  server.close(() => process.exit(0));
});
