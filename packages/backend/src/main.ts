#!/usr/bin/env node
// @nx-target-name: serve
import 'dotenv/config';
import cors from 'cors';
import express from 'express';

// The backend is being rebuilt from scratch, one step at a time.

const host = process.env.HOST ?? 'localhost';
const port = process.env.PORT ? Number(process.env.PORT) : 3000;

const app = express();
app.use(cors());
app.use(express.json());

app.get('/', (_req, res) => {
  res.json({ message: 'POTUZHNI API' });
});

const server = app.listen(port, host, (error?: Error) => {
  if (error) throw error;
  console.log(`[ ready ] http://${host}:${port}`);
});

process.on('SIGTERM', () => {
  server.close(() => process.exit(0));
});
