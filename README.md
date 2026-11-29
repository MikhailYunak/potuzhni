# POTUZHNI

**See the tender before it drops.** POTUZHNI finds dated public signals (council decisions, zoning plans, land sales, budget lines, grants) that lead to a public tender. It forecasts when the tender will be published and freezes that forecast. Then it checks the forecast against the tender that actually appeared.

Built by team Potuzhni for Prompt Strategy Hackathon 05 (Viran challenge).

- **Method:** [`docs/plan.md`](docs/plan.md)
- **Project brief:** [`potuzhni-project-brief.md`](potuzhni-project-brief.md) covers the pipeline, rules, verdicts, interfaces and limits.
- **Results:** [`docs/runs/README.md`](docs/runs/README.md) lists every run and every proven case, with full chains.

![Run report with the map](docs/screenshots/4-map.png)

## How it works

```text
Sphere (CPV) + domain + area + as-of date (C)
 1 Generator    20 hypotheses: event (X) → chain → tender
 2 Researcher   web search before C → dated signals (X), checked by code
 3 Forecaster   buyer, tender, CPV, place → forecast (Y′) = x + delay + adjustments, frozen
 4 Validator    real tenders after C (dataset + TED) → actual tender (Y): hit / early / late / …
 5 Locate       project place → map point (OpenStreetMap)
```

Sources come first. Web results are filtered in code to official sites (governments, municipalities, decision systems, the EU). Official TED records (prior information notices, expiring contracts) are collected by code and only read by a model. A stronger model gives an on-demand deep analysis of one forecast for your business. Agents are built with the Vercel AI SDK, run through OpenRouter and answer in structured formats. Code owns cutoffs, the forecast formula and verdicts. The run streams to the browser as an AI SDK UI message stream.

## Quick start

Requirements: Node 24, pnpm (the pinned version in `package.json`), an OpenRouter key and a SerpAPI key.

```bash
pnpm install --frozen-lockfile
cp .env.example .env        # set OPENROUTER_API_KEY and SERPAPI_API_KEY
pnpm nx run-many -t serve -p backend frontend
```

Open http://localhost:4200, pick a sphere, an area and the as-of date (C), and run the search. The backend listens on http://localhost:3000.

For validation against the Viran dataset, put its Parquet files in `data/` (see the brief, section 5). TED is queried live and needs no key.

## Commands

| Command | What it does |
| --- | --- |
| `pnpm nx run backend:pipeline -- --cpv 45 --country FI --as-of 2026-05-01` | Runs the whole pipeline in the terminal. Use `--region EUROPE` for a region, or leave out both `--country` and `--region` for the whole world. `--city Tampere` limits the official records to that city's buyers, and `--official-only` skips the web search. `--hypotheses` and `--researched` change the run's size. |
| `pnpm nx run backend:replay -- <runId> [--frozen [--save]]` | Re-forecasts a saved run's signals, or with `--frozen` re-validates its frozen forecasts, without new web searches. |
| `pnpm nx run backend:export -- <runId>` | Writes the run as Markdown to `docs/runs/<runId>.md`. |
| `pnpm nx run backend:geocode -- <runId>` | Adds map points to an older run. |
| `pnpm nx run-many -t typecheck` | Type-checks every package. |
| `pnpm lint` / `pnpm format` | Biome lint and format. |

## Repository

```text
packages/contracts   @org/contracts: shared Zod schemas and types (run input, records, report, stream parts)
packages/backend     Express API + pipeline (src/pipeline, src/search, src/geo, src/dataset, src/config)
packages/frontend    React + Vite + shadcn/ui: search, live run, report with map, favorites
docs/plan.md         the method
docs/runs/           exported run reports and the index of proven cases
docs/screenshots/    UI screenshots
data/                (gitignored) dataset Parquet files, run files, favorites, caches
```

Runs are saved to `data/potuzhni/runs/<runId>.json` and favorites to `data/potuzhni/favorites.json`. Every setting and its default is listed in `.env.example`: models per agent, run size, keep threshold, signal window, minimum historical sample.

## Notes

- Apps read `@org/contracts` from source through the `@org/source` export condition. Backend `tsx` commands pass `--conditions=@org/source`. After changing dependencies, run `pnpm nx sync`.
- The Viran dataset has a research licence and contains personal data. Never commit `data/`.
