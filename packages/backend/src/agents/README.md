# V3 agents

The workflow has three model roles: Hypothesis Generator, Evidence Reviewer, and Forecast Agent. Route A gets bounded DuckDB history. Route B searches the web for each approved hypothesis with the backend's search tool (`src/search-tool/`). Both review source evidence before calculating a forecast. The Forecast Agent runs only for a reviewed timing anchor without eligible calibration.

## Run

Use the repo's pinned pnpm version. Set `OPENROUTER_API_KEY` in the backend's local `.env`; route B also needs `BRAVE_API_KEY` or `SERPAPI_API_KEY`. The model settings are listed in `.env.example`. Route A also needs the local Parquet data. All input file arguments below are absolute paths.

```sh
pnpm nx run backend:agents -- run /tmp/input.json          # generate, search (B), review in one go
pnpm nx run backend:agents -- generate /tmp/input.json
pnpm nx run backend:agents -- search RUN_ID                # route B: writes search-exports.json
pnpm nx run backend:agents -- review RUN_ID [/tmp/search-exports.json|-] [/tmp/calibrations.json]
pnpm nx run backend:agents-test
```

An illustrative input with a synthetic catalog:

```json
{
  "route": "B",
  "asOf": "2026-03-15",
  "countries": ["FI"],
  "products": [{ "id": "lifts", "name": "Passenger lifts", "cpvs": ["424"] }]
}
```

Use `route: "A"` for historical discovery and omit the export argument on review.

## Route B: generator, search admission and search

The generator proposes up to `VIRAN_MAX_ANGLES` ideas with different mechanisms per product (replacement in an investment plan, new building, funding, reorganisation, new guidance) and 1–3 plain queries each, at least one in the country's language. The search admission check (`search-admission.ts`) is code: it drops queries aimed at tender notice portals (Hilma, TED, Doffin, …; those pages are outcomes, not early signals), queries in syntax web search does not support, and queries already searched. An idea with no usable query is `skipped` with the reason; the others are `ready`.

`search RUN_ID` (`search-handoff.ts`) runs the search tool once per ready hypothesis, with the run's `asOf`, inside `runs/<id>/search/`. The tool's code-checked findings become reviewer evidence:

- exported: `candidate_needs_review` (the quote names the product, supports the hypothesis, has a dated source on or before `asOf`) and `counter_evidence` (code-checked but shows the purchase was already made, bundled or cancelled);
- each quote is the source's exact wording, inside a source passage of at most 12 000 characters that contains every quote, so the reviewer can trace it;
- a timing anchor is passed on only when its full date and quote are in the source.

A completed search with no findings is an empty handoff. A search that failed (provider or model error) is not a completed search: it is kept in `search-state.json` and resumed by the next `search RUN_ID` without paying for the search again. A used-up budget stops searching; the handoffs so far are saved. `review RUN_ID` on route B reads the run's `search-exports.json` unless a file (or `-`) is given.

The [Zod contract](contracts.ts) lists the evidence fields. An external tool can still supply its own `{ hypothesisId, toolRunId, evidence }` array to `review`: preserve the original source excerpt containing the exact quotes, redact personal contacts, and use null for unknown publication dates and buyers.

An optional fourth argument on `review` is a file containing an array of completed calibration cohorts. Use `-` in place of the search file to pass calibration on route A. Offsets are signed calendar days from the declared anchor to publication. Cohorts must end by `asOf`.

Each run saves its plan, search handoffs, attempt evidence, `budget.json` (all model, JEV and search-tool costs) and write-once `frozen-forecasts.json` inside `VIRAN_STATE_DIR/runs/<id>`. A later outcome verifier can consume that file. This entry point takes no actual tender outcomes.
