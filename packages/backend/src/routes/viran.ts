import { type Request, type Response, Router } from 'express';
import { z } from 'zod';
import {
  findExpiringContracts,
  findSingleBidAwards,
  getDocumentText,
  getOverview,
  getTender,
  runReadOnlySql,
  searchDocuments,
  searchNotices,
} from '../db/viran-reader.js';

// HTTP access to the Viran dataset reader. Every endpoint returns JSON.
//   GET  /api/viran/overview
//   GET  /api/viran/notices?q=&country=&type=&cpv=&buyer=&buyerId=&from=&to=&limit=
//   GET  /api/viran/tenders/:tenderId
//   GET  /api/viran/contracts/expiring?from=&to=&country=&cpv=&singleBid=true&limit=
//   GET  /api/viran/awards/single-bid?country=&cpv=&from=&limit=
//   GET  /api/viran/documents/search?q=&tenderId=&limit=
//   GET  /api/viran/documents/:documentId?offset=&length=
//   POST /api/viran/sql   { "sql": "SELECT ...", "limit": 200 }

export const viranRouter: Router = Router();

const date = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD')
  .optional();
const limit = z.coerce.number().int().positive().optional();
const text = z.string().trim().min(1).optional();
const bool = z
  .enum(['true', 'false', '1', '0'])
  .transform((v) => v === 'true' || v === '1')
  .optional();

/** Wraps a handler: validates input with zod, runs it, maps errors to 400/500. */
function handle<T>(
  schema: z.ZodType<T, z.ZodTypeDef, unknown>,
  pick: (req: Request) => unknown,
  run: (input: T) => Promise<unknown>,
) {
  return async (req: Request, res: Response) => {
    const parsed = schema.safeParse(pick(req));
    if (!parsed.success) {
      res
        .status(400)
        .json({ error: 'Invalid input', issues: parsed.error.issues });
      return;
    }
    try {
      const result = await run(parsed.data);
      if (result === null) {
        res.status(404).json({ error: 'Not found' });
        return;
      }
      res.json(result);
    } catch (error) {
      const message = (error as Error).message;
      const isQueryError = /Error:|allowed|statement/i.test(message);
      res.status(isQueryError ? 400 : 500).json({ error: message });
    }
  };
}

viranRouter.get(
  '/overview',
  handle(z.object({}), () => ({}), getOverview),
);

viranRouter.get(
  '/notices',
  handle(
    z.object({
      q: text,
      country: text,
      type: z
        .enum([
          'prior_info',
          'competition',
          'award',
          'modification',
          'cancellation',
        ])
        .optional(),
      cpv: text,
      buyer: text,
      buyerId: text,
      from: date,
      to: date,
      limit,
    }),
    (req) => req.query,
    ({ type, cpv, ...rest }) =>
      searchNotices({ ...rest, noticeType: type, cpvPrefix: cpv }),
  ),
);

viranRouter.get(
  '/tenders/:tenderId',
  handle(
    z.object({ tenderId: z.string().uuid() }),
    (req) => req.params,
    ({ tenderId }) => getTender(tenderId),
  ),
);

viranRouter.get(
  '/contracts/expiring',
  handle(
    z.object({
      from: date,
      to: date,
      country: text,
      cpv: text,
      singleBid: bool,
      limit,
    }),
    (req) => req.query,
    ({ cpv, singleBid, ...rest }) =>
      findExpiringContracts({
        ...rest,
        cpvPrefix: cpv,
        singleBidOnly: singleBid,
      }),
  ),
);

viranRouter.get(
  '/awards/single-bid',
  handle(
    z.object({ country: text, cpv: text, from: date, limit }),
    (req) => req.query,
    ({ cpv, ...rest }) => findSingleBidAwards({ ...rest, cpvPrefix: cpv }),
  ),
);

viranRouter.get(
  '/documents/search',
  handle(
    z.object({
      q: z.string().trim().min(2),
      tenderId: z.string().uuid().optional(),
      limit,
    }),
    (req) => req.query,
    searchDocuments,
  ),
);

viranRouter.get(
  '/documents/:documentId',
  handle(
    z.object({
      documentId: z.coerce.number().int().positive(),
      offset: z.coerce.number().int().min(0).optional(),
      length: z.coerce.number().int().positive().optional(),
    }),
    (req) => ({ ...req.params, ...req.query }),
    ({ documentId, offset, length }) =>
      getDocumentText(documentId, offset, length),
  ),
);

viranRouter.post(
  '/sql',
  handle(
    z.object({ sql: z.string().min(1), limit }),
    (req) => req.body,
    ({ sql, limit: max }) => runReadOnlySql(sql, max),
  ),
);
