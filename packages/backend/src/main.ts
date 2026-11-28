#!/usr/bin/env node
// @nx-target-name: serve
import './config/load-env.js';
import './settings.js';

import cors from 'cors';
import express from 'express';
import { datasetRouter } from './routes/dataset.js';
import { mapRouter } from './routes/map.js';
import { createSignalsRouter } from './routes/signals.js';

const host = process.env.HOST ?? 'localhost';
const port = process.env.PORT ? Number(process.env.PORT) : 3000;

const app = express();
app.use(cors());
app.use(express.json());

app.get('/', (_req, res) => {
  res.json({ message: 'POTUZHNI API' });
});

app.use('/api/dataset', datasetRouter);
app.use('/api/map', mapRouter);
app.use('/api/signals', createSignalsRouter());

const server = app.listen(port, host, async (error?: Error) => {
  if (error) {
    throw error;
  }
  console.log(`[ ready ] http://${host}:${port}`);
  // Set when Nx waits for this server to be ready
  if (process.env.NX_READY_SIGNAL_SOCKET) {
    try {
      // Function keeps TypeScript and bundlers from rewriting or bundling the import
      const load = new Function('s', 'return import(s)') as (
        s: string,
      ) => Promise<{ emitReadySignal(server: unknown): boolean }>;
      (await load('@nx/js/ready-signal')).emitReadySignal(server);
    } catch {
      // @nx/js isn't installed
    }
  }
});

process.on('SIGTERM', () => {
  server.close(() => process.exit(0));
});
