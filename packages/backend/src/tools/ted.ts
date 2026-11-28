// AI SDK tools over the live TED Search API (src/clients/ted).
// Use them for *current* notices; the Viran parquet dataset (tools over db/) is the history.
import { tool } from 'ai';
import { z } from 'zod';
import {
  getTedNotice,
  getTedProcedure,
  searchTedByQuery,
  searchTedNotices,
  type TedNotice,
  type TedSearchResult,
} from '../clients/ted/index.js';

const MAX_TOOL_ROWS = 50;

/** Drops empty fields so the model reads fewer tokens. */
function compact(
  notice: TedNotice,
  withDescription: boolean,
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(notice)) {
    if (key === 'pdfUrl' || (key === 'description' && !withDescription))
      continue;
    if (value === null || value === false) continue;
    if (Array.isArray(value) && value.length === 0) continue;
    out[key] = value;
  }
  return out;
}

function toolResult(result: TedSearchResult, withDescription: boolean) {
  return {
    query: result.query,
    totalCount: result.totalCount,
    returned: result.notices.length,
    notices: result.notices.map((n) => compact(n, withDescription)),
  };
}

/** Errors go back to the model as data, so it can fix its query and retry. */
async function safely<T>(
  run: () => Promise<T>,
): Promise<T | { error: string }> {
  try {
    return await run();
  } catch (error) {
    return { error: (error as Error).message };
  }
}

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'YYYY-MM-DD');
const limit = z.number().int().min(1).max(MAX_TOOL_ROWS).default(20);

export const tedSearchNotices = tool({
  description:
    'Search LIVE notices on TED (EU public procurement journal, all EU/EEA countries). ' +
    'Use for recent or open tenders, prior information notices (early signals) and recent awards. ' +
    'Results are newest first and carry publicationNumber + url: cite them.',
  inputSchema: z.object({
    text: z
      .string()
      .optional()
      .describe('Full-text words anywhere in the notice'),
    titleText: z.string().optional().describe('Words in the notice title'),
    buyerName: z
      .string()
      .optional()
      .describe('Buyer (contracting authority) name contains'),
    countries: z
      .array(z.string())
      .optional()
      .describe('Buyer countries, any ISO code: FI, NO, DE, US or FIN, USA'),
    cpv: z
      .array(z.string())
      .optional()
      .describe(
        'CPV codes; 2-7 digits is a prefix, e.g. 48 = software, 33 = medical',
      ),
    stages: z
      .array(z.enum(['planning', 'competition', 'award']))
      .optional()
      .describe(
        'planning = prior information notice, competition = open call, award = result',
      ),
    publishedLastDays: z.number().int().min(0).max(3650).optional(),
    publishedFrom: date.optional(),
    publishedTo: date.optional(),
    deadlineFrom: date.optional().describe('Tender deadline on/after'),
    deadlineTo: date.optional(),
    contractEndFrom: date
      .optional()
      .describe('Contract ends on/after (re-tender signal)'),
    contractEndTo: date.optional(),
    onlyOpen: z
      .boolean()
      .default(false)
      .describe('Only notices still active on TED'),
    withDescription: z
      .boolean()
      .default(false)
      .describe('Include a 600-char description'),
    limit,
    page: z.number().int().min(1).default(1),
  }),
  execute: ({ onlyOpen, withDescription, limit, page, ...filters }) =>
    safely(async () =>
      toolResult(
        await searchTedNotices(filters, {
          limit,
          page,
          scope: onlyOpen ? 'ACTIVE' : 'ALL',
        }),
        withDescription,
      ),
    ),
});

export const tedExpertSearch = tool({
  description:
    'Run a raw TED expert query when tedSearchNotices filters are not enough. Syntax: ' +
    'field=value, field IN (a b), field~"phrase", FT~"full text", prefix 48*, AND/OR/NOT, ( ), ' +
    'dates YYYYMMDD or today(-N) with >= <=, optional trailing "SORT BY publication-date DESC". ' +
    'Useful fields: notice-type (pin-only, cn-standard, can-standard, can-modif, veat), ' +
    'publication-date, buyer-country (ISO-3: FIN, NOR, DEU), buyer-name, classification-cpv, ' +
    'deadline-receipt-tender-date-lot, contract-duration-end-date-lot, procedure-type, ' +
    'winner-name, procedure-identifier. On an error, read it and fix the query.',
  inputSchema: z.object({
    query: z.string().min(3),
    withDescription: z.boolean().default(false),
    limit,
    page: z.number().int().min(1).default(1),
  }),
  execute: ({ query, withDescription, limit, page }) =>
    safely(async () =>
      toolResult(
        await searchTedByQuery(query, { limit, page }),
        withDescription,
      ),
    ),
});

export const tedGetNotice = tool({
  description:
    'Get one TED notice by publication number (e.g. 825248-2026) with its description. ' +
    'Set withProcedure to also get every notice of the same procedure (PIN -> CN -> award).',
  inputSchema: z.object({
    publicationNumber: z.string().regex(/^\d{1,8}-\d{4}$/),
    withProcedure: z.boolean().default(false),
  }),
  execute: ({ publicationNumber, withProcedure }) =>
    safely(async () => {
      const notice = await getTedNotice(publicationNumber);
      if (!notice) return { error: `No TED notice ${publicationNumber}` };
      const procedure =
        withProcedure && notice.procedureId
          ? await getTedProcedure(notice.procedureId)
          : [];
      return {
        notice: compact(notice, true),
        procedure: procedure.map((n) => compact(n, false)),
      };
    }),
});

/** All TED tools; pick a subset per agent with `activeTools`. */
export const tedTools = { tedSearchNotices, tedExpertSearch, tedGetNotice };
