# POTUZHNI backend architecture

Express 5 API + agents built with the [Vercel AI SDK](https://ai-sdk.dev) (`ai` v5).
Data comes from the Viran parquet dataset (DuckDB views, see `src/db/README.md`)
and, later, external APIs such as TED.

## Folders (`src/`)

```
main.ts          Express bootstrap: middleware, mounts routers. No logic.
config/          config.ts: every model, budget, limit and policy number, read once from
                 packages/backend/.env and validated with zod (keys listed in .env.example).
                 load-env.ts: side-effect import that loads packages/backend/.env; import it first
                 in every entry point. Leaf module: imports nothing from src/.
ai/model.ts      LLM provider (OpenRouter). getModel(role, budget?) is the only way to get a chat model.
ai/judge.ts      judge(state, questions, budget?): the JEV decisions model (typesafe/jev-*). It is
                 not a chat model: it answers typed questions (noul = yes/no 0..1, choice,
                 score) over the Decisions API, with numbers only and no written reason.
                 Client: clients/openrouter/decisions.ts.
ai/budget.ts     RunBudget: per-run cost (OpenRouter usage accounting), total spend in
                 data/viran/spend.json, search/fetch counters, BudgetExceededError.
db/              Data access over the parquet files. Plain functions, no `ai` imports.
clients/         External APIs. Plain functions, no `ai` imports.
                 clients/ted/ = TED Search API (live EU notices), see its README.md.
tools/           AI SDK tool() wrappers over db/ and clients/, one file per source:
                 tools/ted.ts exports `tedTools = { tedSearchNotices, tedExpertSearch, tedGetNotice }`.
agents/<name>/   One agent per folder:
                   agent.ts   new Experimental_Agent({ model, system, tools, stopWhen })
                   prompt.ts  the system prompt as a constant
                   schema.ts  zod output schema, if the agent returns structured data
workflows/       Several agents chained or run in parallel, as plain async functions. (add when needed)
routes/          HTTP routers: validate input with zod, call a reader, agent or workflow.
scripts/         tsx scripts for smoke tests and one-off data jobs.
```

## Dependency direction

```
routes -> workflows -> agents -> tools -> db / clients
```

Imports only go to the right. `db/` and `clients/` never import `ai`, so they stay
reusable from routes, scripts and tests. Agents never run SQL themselves; they call tools.

## Current HTTP API

| Prefix       | Router             | What                                              |
| ------------ | ------------------ | ------------------------------------------------- |
| `/api/dataset` | `routes/dataset.ts`  | Read the Viran dataset (notices, tenders, docs, SQL) |
| `/api/map`   | `routes/map.ts`    | Tender points and filters for the frontend map    |

## Adding an agent

```ts
// src/agents/expiring-contracts/agent.ts
import { Experimental_Agent as Agent, stepCountIs } from 'ai';
import type { RunBudget } from '../../ai/budget.js';
import { getModel } from '../../ai/model.js';
import { datasetTools } from '../../tools/dataset.js';
import { SYSTEM_PROMPT } from './prompt.js';

// A factory, not a singleton: each run passes its own budget.
export const createExpiringContractsAgent = (budget: RunBudget) =>
  new Agent({
    model: getModel('scout', budget),
    system: SYSTEM_PROMPT,
    tools: datasetTools,
    stopWhen: stepCountIs(8),
  });

// usage: const { text, steps } = await createExpiringContractsAgent(budget).generate({ prompt });
```

## Rules of thumb

- **One job per agent.** Compose bigger flows in `workflows/`, not in a giant prompt.
- **Small tool results.** Tools cap rows and truncate document text. The model's context is the budget.
- **Cite everything.** Tool results carry `tender_id`, `notice_ref` and `url`; agents must quote
  them so every prediction is traceable to real dated notices (a judging criterion).
- **Reuse tools.** Tool sets are shared objects; an agent picks a subset with `activeTools`.
- **Docs, not memory.** Check AI SDK v5 APIs in the docs (context7 `/vercel/ai`) before using them.
- **Env:** one file, `packages/backend/.env`; every key with its default is in `packages/backend/.env.example`.
  Read settings through `config` (`src/config/config.ts`), not `process.env`. `OPEN_ROUTER` is still
  accepted as the old name of `OPENROUTER_API_KEY`. Check with
  `pnpm nx run backend:config-try --outputStyle=stream` (add `-- --ping` to call each model once).
- **Budget:** inside a run, always `getModel(role, budget)` and call `budget.useSearch()` /
  `budget.useFetch()` before each web search / page fetch. On `BudgetExceededError` save
  `budget.snapshot()` with the run state; `RunBudget.restore(snapshot)` resumes.
