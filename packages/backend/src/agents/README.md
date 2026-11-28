# V3 agents

The workflow has three model roles: Hypothesis Generator, Evidence Reviewer, and Forecast Agent. Route A gets bounded DuckDB history. Route B emits an approved search prompt and waits for the other branch's search tool. Both review source evidence before calculating a forecast. The Forecast Agent runs only for a reviewed timing anchor without eligible calibration.

## Run

Use the repo's pinned pnpm version. Set `OPENROUTER_API_KEY` in the backend's local `.env`. The three model settings are listed in `.env.example`. Route A also needs the local Parquet data. All input file arguments below are absolute paths.

```sh
pnpm nx run backend:agents -- generate /tmp/input.json
pnpm nx run backend:agents -- review RUN_ID /tmp/search-exports.json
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

Use `route: "A"` for historical discovery and omit the export argument on review. Route B emits `hypotheses[].search.prompt` for each ready hypothesis. Ready means the catalog and search-field checks passed. Review the proposed source and query before spending search quota. The search tool can normalize its existing output to an array of `{ hypothesisId, toolRunId, evidence }` records. Use the returned hypothesis ID. Supply `evidence: []` for a completed search with no findings. The [Zod contract](contracts.ts) lists the evidence fields. Preserve the original source excerpt containing the exact quotes, redact personal contacts, and use null for unknown publication dates and buyers.

An optional fourth argument on `review` is a file containing an array of completed calibration cohorts. Use `-` in place of the search file to pass calibration on route A. Offsets are signed calendar days from the declared anchor to publication. Cohorts must end by `asOf`.

Each run saves its plan, attempt evidence and write-once `frozen-forecasts.json` inside `VIRAN_STATE_DIR/runs/<id>`. A later outcome verifier can consume that file. This entry point takes no actual tender outcomes or live search credentials.
