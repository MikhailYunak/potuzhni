# POTUZHNI project brief

**Prompt Strategy Hackathon 05 · Viran challenge · Team Potuzhni**
**Submission deadline: Sunday 29 November 2026, 15:00 Helsinki time.**

POTUZHNI helps a supplier see a public tender before the buyer publishes it. It reads public news and decisions for events that lead to a purchase, forecasts when the tender will appear, freezes the forecast, and then checks it against the tender that was actually published. Viran judges the originality of the signal method, the quality of the dated proof and how easily someone can reproduce the reasoning. Every result shows its whole chain, with sources, dates and the formula behind each number.

The method is set out in [`docs/plan.md`](docs/plan.md). The results are in [`docs/runs/README.md`](docs/runs/README.md).

## 1. Terms

| Term | Meaning |
| --- | --- |
| **As-of date (C)** | The date the forecast is made. Signals must be published before C. Real tenders are checked after C. |
| **Signal (X)** | A dated public event before C that leads, directly or through several steps, to a tender: a council decision, a zoning plan, a land sale, a budget line, a grant, a permit. **x** is the publication date of its source. |
| **Forecast (Y′)** | The tender predicted from X: buyer, subject, CPV, project place, a date and an interval. It is saved (frozen) before any tender after C is read. |
| **Actual tender (Y)** | The first public notice of the matching project after C: a call for competition, or a prior information notice (PIN) that announces it. **y** is its publication date. |

## 2. What a run does

A run takes a **sphere** (one CPV prefix), an optional **domain** inside it, an **area** (countries, world regions, or the whole world), an optional **city** and the **as-of date (C)**. Five steps follow, plus an official-records step. Sources come first: models only read the data they are given, and code decides what counts as a source. Code owns every transition, cutoff and verdict. The models only fill in their own step and answer in fixed structured formats.

```text
Sphere + domain + area + C
 1 Generator    20 hypotheses: event X → chain of steps → tender, 2–12 months lead
 2 Researcher   web search before C for the 8 most promising hypotheses → signals X
                code drops a signal without a returned source, without a date,
                dated on or after C, or older than 6 months before C
 3 Forecaster   buyer, tender, CPV, place, event kind → Y′ = x + delay + adjustments
                saved (frozen) before step 4 reads any tender after C
 4 Validator    dataset + TED tenders after C → judge: same buyer AND same project?
 5 Locate       project place → map point (OpenStreetMap), no hard-coded coordinates
```

**1 · Generator.** It writes 20 concrete, searchable events that lead to a tender in the sphere, directly or through a chain (land acquisition → planning → permit → contractor selection → material procurement). Each hypothesis has a chain, likely buyers, products and CPV codes, a lead time, a research brief and search queries. For an area with several countries, the queries name one country each and use its language.

**2 · Researcher.** This is a tool-using agent with Google search through SerpAPI and a page reader. **Only official sources reach it.** Code filters every result list to the sites of governments, agencies, municipalities, wellbeing counties, their decision systems (CloudNC, Dynasty, Tweb, paatokset.*, Polish BIP), infrastructure managers, official gazettes and the EU (`config/official-sources.ts`). Finnish municipalities' domains come from Statistics Finland's open classification of municipalities. News sites, blogs, social media and aggregators are dropped and counted. Google results are limited to the 6 months before C. The agent has 2 searches and 3 page reads per hypothesis and 20 searches per run. In regional runs it searches country by country, setting Google's country and writing in that country's language. A hypothesis is kept when its confidence reaches 0.5 and at least one signal survives the code checks. Searches and pages are cached on disk, so a rerun costs nothing.

**2b · Official records.** Code, not an agent, collects structured public records published before C for the sphere, area and city:
- TED prior information notices: procurements a buyer has announced;
- for recurring purchases (not works), award notices whose contract ends within a year after C.

A model only reads these records and picks the relevant ones by id, and code drops any pick that names no listed record. The picks become signals (X) and go through the same forecast, freeze and validation. A forecast made from a prior notice needs a call for competition as its Y. The **Official records only** option runs this step without any web search.

**3 · Forecaster.** It names the purchasing organisation, the tender's subject, CPV codes, keywords naming the project or site, the project's place (city, region, country) and the kind of event. Code then computes the date:

```text
Y′ = x + base delay + Σ adjustments          interval = Y′ ± spread
base delay:  a date the source states   → "stated"     (e.g. "procurement in 2028")
             else ≥ 3 validated cases of the same event kind with Y before C → "historical"
             else the expert milestone table (config/milestones.ts) → "expert", confidence × 0.7
adjustments: conditions the signal confirms (financing secured, permit granted), capped at ±50 %
```

The historical delays come from POTUZHNI's own validated cases, signal X to real tender Y, counting only cases whose Y was public before C. For published procurement plans they also come from the dataset's PIN → call delays before C. So the system calibrates itself as it proves cases, and it never looks past C. The forecasts are written to the run file before step 4 starts.

**4 · Validator.** The candidates are the dataset's calls for competition and PINs after C, plus a TED search (Search API v3) by the project's proper names and by buyer within the forecast's CPV divisions. Code shortlists them by word overlap. A judge model then answers two separate questions, "same buyer?" and "same project?", and code accepts a match only when both are yes. Y is the earliest notice of the matching project.

| Verdict | Meaning |
| --- | --- |
| `hit` | Same buyer and project, and y lies inside the forecast interval. |
| `early` / `late` | Same buyer and project, published before or after the interval. |
| `no_match` | No matching notice after C. |
| `before_c` | The whole interval ended before C: the tender would already have been public, so it is not a forecast. |
| `not_due` | The interval starts after today, so it cannot be judged yet. |
| `no_coverage` | The project is in a country no tender source covers. TED covers the EU/EEA, Switzerland and the UK. |

The report always shows y − Y′ (error) and y − x (lead from the signal).

**Deep analysis (on demand).** In a forecast's sidebar, "Deep analysis" sends that forecast's chain and the supplier's own description ("About your business") to a stronger model (`POTUZHNI_DEEP_MODEL`, default Claude Sonnet 5.5). It returns the fit (strong, possible, weak), reasons, risks, next steps with dates and open questions. It reads only what it is given and searches nothing.

**5 · Locate.** Each forecast is put on the map from the names in the run: the Forecaster's site and city with its region, then the signal's place, the TED buyer city, and finally the country. OpenStreetMap Nominatim turns the names into coordinates, at most one request per second, cached on disk. The most specific name found sets the point's precision (site, city, region, country), and the map shows it.

## 3. Proof so far

Seven runs with C = 2026-05-01 cost $0.01–0.04 each with Haiku 5.5. The official-records run cost $0.0075 and used no web search. Full chains are in `docs/runs/`.

| Signal (X) | Forecast (Y′) | Actual tender (Y, TED) | Verdict |
| --- | --- | --- | --- |
| Budget proposal funds Main Road 9 Tampere–Orivesi (2025-11-20) | 2026-03-20 [01-04 … 06-03] | 325820-2026, Vt 9 Tampere–Orivesi 1. vaihe, PIN (2026-05-12) | Hit, +53 d |
| Budget proposal funds the Liminka–Oulu double track (2025-11-20) | 2026-04-19 [02-03 … 07-03] | 383178-2026, market dialogue PIN (2026-06-04) | Hit, +46 d |
| Padasjoki council approves a €10M school (2026-03-18) | 2026-09-14 [07-01 … 11-28] | 675031-2026, Pappilanmäen koulu, PIN (2026-10-01) | Hit, +17 d |
| Budget proposal funds Main Road 4 Vestonmäki–Toivakka (2025-11-20) | 2026-04-19 [02-03 … 07-03] | 571615-2026, call (2026-08-18) | Late, +121 d |
| Allmannshofen (Bavaria) wastewater plant upgrade announced (2025-12-01) | 2026-05-01 [03-17 … 06-15] | 418425-2026, call (2026-06-18) | Late, +48 d |
| Jämsä health centre gets loan authority (2026-02-12) | 2026-09-25 [07-12 … 12-09] | 340804-2026, call (2026-05-19) | Early, −129 d |
| Helsinki PIN: Kontula daycare new-build (official record, 2026-04-30) | 2026-06-25 [05-26 … 07-25] | 454264-2026, call (2026-07-02) | Hit, +7 d |
| Jyväskylä PIN: Kauramäki daycare-school (official record, 2026-03-16) | 2026-05-11 [04-11 … 06-10] | Hilma 48633, call (2026-05-10) | Hit, −1 d |
| Kuopio school network plan (2026-02-16) | 2026-07-16 [05-02 … 09-29] | 386669-2026, Kaarenhovi kindergarten, PIN (2026-06-05) | Hit, weak: same buyer and need, not a named site |

What the runs show:
- Construction-type spheres, where a decision leads to a works tender, suit the method best.
- Medical equipment found no match: its purchases follow signals less directly.
- Worldwide and regional runs find many signals, but Y can only be checked where TED publishes.
- The two timing misses show that the expert delay table is coarse. This is what the historical calibration is for.

**Disclosures for the write-up:**
- PINs count as Y and are labelled.
- One run's validation was re-run on its unchanged frozen forecasts after a Validator fix.
- Delays in these runs came from the expert table, because no earlier validated case predates C = 2026-05-01.
- The Kuopio match is weak.
- Searches replay history through today's Google index, limited by date.

## 4. Repository and interfaces

Nx monorepo, TypeScript, pnpm.

| Package | Role |
| --- | --- |
| `packages/contracts` (`@org/contracts`) | Zod schemas and inferred types shared by backend and frontend: run input, every record, the report, stream data parts, favorites. |
| `packages/backend` | Express API and the pipeline: `src/pipeline/*` (generator, researcher, forecaster, validator, locate, history, run), `src/search/*` (SerpAPI, page reader, TED), `src/geo/geocode.ts`, `src/dataset/*` (DuckDB over the Parquet dataset), `config/` (settings, milestone table). |
| `packages/frontend` | React + Vite + shadcn/ui: search form, live run, report page with list and map, favorites. |

**API.**
- `POST /api/runs` starts a run and streams it as a Vercel AI SDK UI message stream. Every step update and record is a data part (`data-step`, `data-hypothesis`, `data-research`, `data-forecast`, `data-validation`, `data-place`, `data-run`).
- `GET /api/runs/:id` returns the saved report.
- `GET/POST/DELETE /api/favorites` manages saved forecasts.
- `GET /api/products` powers the domain autocomplete.

**Storage.** Each run is one JSON file in `data/potuzhni/runs/`, rewritten after every step. Favorites live in `data/potuzhni/favorites.json`. Caches for searches, pages, TED and geocoding are in `data/potuzhni/cache/`. `data/` is gitignored: the Viran dataset has a research licence and personal data.

**Frontend.**
- Search form: sphere, domain, area (countries, regions or the whole world) and C.
- Live run: steps and hypothesis cards stream in.
- Report: the list next to a map, coloured by verdict. Each forecast is a time line (X, C, the interval with Y′, and Y). Clicking a hypothesis or forecast moves the map, and the sidebar holds the whole chain and "Add to favorites".
- Favorites: its own page with a map.

**Models and keys.** Every agent goes through OpenRouter, with `anthropic/claude-haiku-5.5` as the placeholder model per role. The keys are `OPENROUTER_API_KEY` and `SERPAPI_API_KEY`. All settings, with defaults, are in the root `.env.example`.

## 5. Reproduce

```bash
pnpm install --frozen-lockfile
cp .env.example .env            # OPENROUTER_API_KEY, SERPAPI_API_KEY
pnpm nx run-many -t serve -p backend frontend      # http://localhost:4200

# the same pipeline from the terminal
pnpm nx run backend:pipeline -- --cpv 45 --country FI --as-of 2026-05-01
pnpm nx run backend:pipeline -- --cpv 45 --region EUROPE --as-of 2026-05-01

pnpm nx run backend:replay -- <runId> [--frozen [--save]]   # re-forecast or re-validate, no new searches
pnpm nx run backend:export -- <runId>                       # Markdown report into docs/runs/
pnpm nx run backend:geocode -- <runId>                      # map points for an older run
```

The Parquet dataset ([viran-ai/win-before-the-tender-drops](https://huggingface.co/datasets/viran-ai/win-before-the-tender-drops)) goes into `data/` after accepting its terms:

```bash
hf auth login
hf download viran-ai/win-before-the-tender-drops --repo-type dataset --include "data/*" --local-dir .
```

## 6. Limits

- SerpAPI is on the free plan, about 250 searches a month, and a full run uses 16.
- TED covers only the EU/EEA, Switzerland and the UK, and the dataset is a sample (about 300 Finnish calls after May 2026). National portals outside TED are not searched.
- Haiku is the placeholder model and scores conservatively. Stronger models can be set per role in `.env`.
- The judge can still accept a "same need" match (Kuopio). Its reasons are kept in every report for review.
- Geocoding can pick a same-named street when a project name looks like a place ("Osa Mayor" wind park).
- The official-source rules cannot recognise every municipality outside Finland (e.g. German `<town>.de` sites), so some official pages are dropped.
- Forecasts from prior information notices are reliable but less original than indirect signals. Use both kinds.

## 7. Submission checklist

For each case in the write-up, show:
- the original dated source and quote;
- the frozen forecast with its formula and freeze time;
- the first official notice Y with its link;
- the error and the lead days.

Also:
- include at least one plausible forecast that failed, and say why;
- state when a match is weak or a PIN;
- never present a re-forecast (replay without `--frozen`) as a frozen forecast.
