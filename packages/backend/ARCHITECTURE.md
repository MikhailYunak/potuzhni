# POTUZHNI backend

Express serves the existing dataset and map APIs. The v3 agent workflow runs from the backend CLI. See [run instructions and search handoff](src/agents/README.md).

- **Generator** uses dated DuckDB history for Route A or supplier products to produce search prompts for Route B.
- **Evidence Reviewer** independently checks captured sources.
- **Forecast Agent** estimates a window only when prior calibration is unavailable and the reviewed evidence supplies a timing anchor.

Route B runs the search tool for every approved hypothesis (`agents search RUN_ID`, or `agents run INPUT.json` for the whole chain) and hands its code-checked findings to the Evidence Reviewer. The backend archives evidence and freezes forecasts before tender outcomes are loaded. Its agents receive no outcome data during discovery, review or forecasting.

## Search tool (route B)

`src/search-tool/` finds dated public evidence for one hypothesis. It is a fixed pipeline, not an agent, ported from the team's earlier `TS-script_buscar` CLI (pre-existing work):

1. Brave or SerpAPI search (`clients/search/`), at most 3 queries, results dated in the 3 years up to `asOf`. Results from tender notice portals are not read (`clients/search/tender-portals.ts`).
2. JEV ranks the results against the hypothesis (`ai/judge.ts`, Decisions API).
3. The best 4 pages are read (`clients/web/`): HTML, text, JSON and PDF, with SSRF checks and a page cache. Personal e-mail and phone numbers are masked. Long documents are cut to their first passage and the passages that name the hypothesis' product.
4. The `extractor` model returns structured findings: publication date and its quote, exact signal quote, buyer, signal type (incl. `equipment_replacement`), whether the quote names the product, whether the source supports or contradicts the hypothesis, an optional dated timing anchor, and purchase hypotheses.
5. Code checks each quote and date against the page text (`search-tool/evidence.ts`), tolerating PDF line-break hyphenation and keeping the source's exact wording. A full page with both quotes, a date on or before `asOf` and a quote that names the product becomes `candidate_needs_review` when it supports the hypothesis, `counter_evidence` when it contradicts it; everything else stays `research_only` with the reason.

Each run is saved under `VIRAN_STATE_DIR/search/<runId>/` (or `runs/<id>/search/` inside an agent run): `report.json`, `search.json`, `materials.json`, per-attempt model inputs and outputs, and Obsidian notes in `obsidian/`. `--resume` continues an unfinished run from its cache; a finished run is returned with no paid calls. Costs go through `RunBudget`.

```sh
pnpm nx run backend:search-try --outputStyle=stream -- --id h1 --hypothesis "..." --query "..." --as-of 2026-06-01
pnpm nx run backend:search-test
```

Model settings and budgets are in [the backend environment template](.env.example). The existing DuckDB and TED readers remain available to the backend. Run `pnpm nx run backend:config-try` to inspect the current settings without exposing credentials.
