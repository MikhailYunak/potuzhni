# POTUZHNI backend architecture

Express 5 API + agents built with the [Vercel AI SDK](https://ai-sdk.dev) (`ai` v5).
Data comes from the Viran parquet dataset (DuckDB views, see `src/db/README.md`)
and, later, external APIs such as TED.

## Folders (`src/`)

```
main.ts          Express bootstrap: middleware, mounts routers. No logic.
ai/model.ts      LLM provider (OpenRouter). getModel(id?) is the only way to get a model.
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
import { getModel } from '../../ai/model.js';
import { datasetTools } from '../../tools/dataset.js';
import { SYSTEM_PROMPT } from './prompt.js';

export const expiringContractsAgent = new Agent({
  model: getModel(),
  system: SYSTEM_PROMPT,
  tools: datasetTools,
  stopWhen: stepCountIs(8),
});

// usage: const { text, steps } = await expiringContractsAgent.generate({ prompt });
//        expiringContractsAgent.stream({ messages }) for chat UIs
```

## Rules of thumb

- **One job per agent.** Compose bigger flows in `workflows/`, not in a giant prompt.
- **Small tool results.** Tools cap rows and truncate document text. The model's context is the budget.
- **Cite everything.** Tool results carry `tender_id`, `notice_ref` and `url`; agents must quote
  them so every prediction is traceable to real dated notices (a judging criterion).
- **Reuse tools.** Tool sets are shared objects; an agent picks a subset with `activeTools`.
- **Docs, not memory.** Check AI SDK v5 APIs in the docs (context7 `/vercel/ai`) before using them.
- **Env:** `OPEN_ROUTER` (API key), `OPENROUTER_MODEL` (default model), `POTUZHNI_PARQUET_DIR` (optional),
  `TED_MIN_INTERVAL_MS` / `TED_TIMEOUT_MS` (TED client pacing, optional).
