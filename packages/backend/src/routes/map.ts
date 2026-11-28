import { Router } from 'express';
import { z } from 'zod';
import { getMapFilters, getMapTenders } from '../db/map-reader.js';

// Tender points for the map.
//   GET /api/map/tenders?west=&south=&east=&north=&limit=&country=&stage=&cpv=&singleBid=&endsWithinDays=
//       → the top `limit` (max 150) tenders inside the bounds, highest priority first
//   GET /api/map/filters
//       → countries, stages and CPV divisions with counts, for the filter bar

export const MAX_MAP_POINTS = 150;

const lon = z.coerce.number().min(-180).max(180);
const lat = z.coerce.number().min(-90).max(90);

const tendersQuery = z
  .object({
    west: lon,
    south: lat,
    east: lon,
    north: lat,
    limit: z.coerce
      .number()
      .int()
      .min(1)
      .max(MAX_MAP_POINTS)
      .default(MAX_MAP_POINTS),
    country: z.string().trim().toUpperCase().length(2).optional(),
    stage: z
      .enum([
        'prior_info',
        'competition',
        'award',
        'modification',
        'cancellation',
      ])
      .optional(),
    cpv: z
      .string()
      .regex(/^\d{2}$/, 'Use a two-digit CPV division')
      .optional(),
    singleBid: z
      .enum(['true', 'false', '1', '0'])
      .transform((v) => v === 'true' || v === '1')
      .optional(),
    endsWithinDays: z.coerce.number().int().min(0).max(3650).optional(),
  })
  .refine((q) => q.south <= q.north, 'south must be <= north');

export const mapRouter: Router = Router();

mapRouter.get('/tenders', async (req, res) => {
  const parsed = tendersQuery.safeParse(req.query);
  if (!parsed.success) {
    res
      .status(400)
      .json({ error: 'Invalid input', issues: parsed.error.issues });
    return;
  }
  const { cpv, ...rest } = parsed.data;
  try {
    res.json(await getMapTenders({ ...rest, cpvDivision: cpv }));
  } catch (error) {
    res.status(500).json({ error: (error as Error).message });
  }
});

mapRouter.get('/filters', async (_req, res) => {
  try {
    res.json(await getMapFilters());
  } catch (error) {
    res.status(500).json({ error: (error as Error).message });
  }
});
