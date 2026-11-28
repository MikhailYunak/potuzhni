import { Router } from 'express';
import { z } from 'zod';
import { SignalJobs } from '../signals/service.js';

const query = z
  .string()
  .trim()
  .min(1)
  .max(600)
  .refine((v) => v.split(/\s+/).length <= 75);
const input = z.discriminatedUnion('mode', [
  z.object({ mode: z.literal('demo') }).strict(),
  z.object({ mode: z.literal('rules') }).strict(),
  z
    .object({
      mode: z.literal('search'),
      engine: z.enum(['auto', 'brave', 'serpapi']).default('auto'),
      queries: z.array(query).min(1).max(3),
      allowPaid: z.literal(true),
    })
    .strict(),
]);

export function createSignalsRouter(jobs = new SignalJobs()): Router {
  const router = Router();
  router.get('/runs', (_req, res) => {
    res.json(
      jobs
        .list()
        .slice(0, 20)
        .map(({ report: _report, ...job }) => job),
    );
  });
  router.get('/runs/:id', (req, res) => {
    const job = jobs.get(String(req.params.id));
    if (!job) {
      res.status(404).json({ error: 'Run not found' });
      return;
    }
    res.json(job);
  });
  router.post('/runs', (req, res) => {
    // Block browser requests from other sites. This API runs on the local laptop.
    const origin = req.get('origin');
    if (
      origin &&
      ![
        'http://localhost:4200',
        'http://127.0.0.1:4200',
        'http://localhost:4300',
        'http://127.0.0.1:4300',
        `http://${req.get('host')}`,
      ].includes(origin)
    ) {
      res.status(403).json({ error: 'Origin is not allowed' });
      return;
    }
    const parsed = input.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error:
          'Use demo, rules, or one to three short search queries with allowPaid: true.',
      });
      return;
    }
    const data = parsed.data;
    const job = jobs.start(
      data.mode === 'search'
        ? { mode: data.mode, engine: data.engine, queries: data.queries }
        : { mode: data.mode },
    );
    if (!job) {
      res
        .status(409)
        .json({ error: 'A run is already active. Wait for it to finish.' });
      return;
    }
    res.status(202).json(job);
  });
  return router;
}
