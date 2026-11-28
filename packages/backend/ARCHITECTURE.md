# POTUZHNI backend

Express serves the existing dataset and map APIs. The v3 agent workflow runs from the backend CLI. See [run instructions and search handoff](src/agents/README.md).

- **Generator** uses dated DuckDB history for Route A or supplier products to produce search prompts for Route B.
- **Evidence Reviewer** independently checks captured sources.
- **Forecast Agent** estimates a window only when prior calibration is unavailable and the reviewed evidence supplies a timing anchor.

Route B hands prompts to the separate search tool and accepts its normalized export. The backend archives evidence and freezes forecasts before tender outcomes are loaded. Its agents receive no outcome data during discovery, review or forecasting.

## Search tool (route B)

`src/search-tool/` finds dated public evidence for one hypothesis. It is a fixed pipeline, not an agent, ported from the team's earlier `TS-script_buscar` CLI (pre-existing work):

1. Brave or SerpAPI search (`clients/search/`), at most 3 queries, results dated on or before `asOf`.
2. JEV ranks the results against the hypothesis (`ai/judge.ts`, Decisions API).
3. The best 4 pages are read (`clients/web/`): HTML, text, JSON and PDF, with SSRF checks and a page cache. Personal e-mail and phone numbers are masked.
4. The `extractor` model returns structured findings: publication date and its quote, exact signal quote, buyer, signal type and purchase hypotheses.
5. Code checks each quote and date against the page text (`search-tool/evidence.ts`). Only a full page with both quotes and a date on or before `asOf` becomes `candidate_needs_review`; everything else stays `research_only`.

Each run is saved under `VIRAN_STATE_DIR/search/<runId>/`: `report.json`, `search.json`, `materials.json`, per-attempt model inputs and outputs, and Obsidian notes in `obsidian/`. `--resume` continues an unfinished run from its cache; a finished run is returned with no paid calls. Costs go through `RunBudget`.

```sh
pnpm nx run backend:search-try --outputStyle=stream -- --id h1 --hypothesis "..." --query "..." --as-of 2026-06-01
pnpm nx run backend:search-test
```

Model settings and budgets are in [the backend environment template](.env.example). The existing DuckDB and TED readers remain available to the backend. Run `pnpm nx run backend:config-try` to inspect the current settings without exposing credentials.
