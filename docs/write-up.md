# POTUZHNI — see the tender before it drops

**Team Potuzhni · Viran challenge "Win before the tender drops"**

POTUZHNI predicts public tenders before they are published. It finds dated public signals (council decisions, budget proposals, zoning plans, grants, permits, a buyer's announced procurement plans), forecasts when the tender will appear, freezes that forecast, and then checks it against the official notice that was actually published. Every number comes with its source, its date and the formula behind it.

## 1. The idea (creativity)

Most tender tools watch procurement data: expiring contracts, past awards, prior notices. Our premise is that the decision to buy is made earlier and is public before the notice. It shows up in a municipal council's minutes, a government budget proposal, a zoning plan or a grant decision. These are **new signal sources**, and we find them **automatically**:

- **Hypotheses, not keywords.** For a sector (CPV) and an area, a model writes 20 *mechanisms* that lead to a tender, often indirect. Examples: "a council approves a school project → design → permit → construction tender", and "a state budget adds funding for a road section → the transport agency tenders the works".
- **Search in the right place and language.** For each mechanism the system searches for real, dated instances published before the as-of date (C). Code filters the results to official sources only: governments, agencies, municipalities and their decision systems, the EU. In regional runs it searches country by country, in each country's own language (German for DE, Polish for PL, Italian for IT, and so on).
- **Official records as a second source.** Code also pulls TED prior information notices (a buyer's announced plans) and expiring contracts for the area before C. A model only reads them and picks the relevant ones by record ID.
- **The system calibrates itself.** Delays come from a date the source states; otherwise from the median of earlier proven cases whose tender was public before C; otherwise from an explicit expert table. Every proven case improves the next forecast.

## 2. The method (interpretability)

Terms: **signal (X)** is a dated public event before C, **forecast (Y′)** is the predicted tender, and **actual tender (Y)** is the first official notice of the matching project after C.

| Step | Who | Explicit rule |
|---|---|---|
| 1 Generator | model | 20 event → tender mechanisms, lead time 2–12 months |
| 2 Researcher | model + code | Searches official sites only. **Code drops** any signal without a source link the search actually returned, without a date, dated on or after C, or older than 6 months before C. |
| 2b Official records | code + model | TED prior notices and expiring contracts before C. The model picks by record ID, and **code drops** picks that name no listed record. |
| 3 Forecaster | model + code | The model names the buyer, tender, CPV and place. **Code computes** Y′ = x + base delay + adjustments (capped at ±50%), with an interval. |
| Freeze | code | Every forecast is saved with a timestamp **before** any tender after C is read. |
| 4 Validator | code + model | Candidates come from TED and the dataset after C. The judge must answer **"same buyer?" and "same project?"**, and code accepts a match only if both are yes. Y is the earliest notice of that project. Code computes the error (Y − Y′) and the lead time (Y − X). |

**Verdicts:**
- `hit`: Y lies inside the forecast interval;
- `early` / `late`: same project, outside the interval;
- `no_match`;
- `due before C`, `not due yet` and `no tender source`: these keep unfair misses out of the score.

The run report shows the whole chain for every forecast: hypothesis → signal with its quote and link → frozen forecast with its formula → official notice.

## 3. Proof: dated cases

There are 7 runs, all with C = 2026-05-01, producing 59 forecasts at $0.01–0.04 per run. **10 matched a real tender: 6 hits (one weak), 2 late, 2 early.**

| Signal (X), public on | Forecast (Y′) | Actual tender (Y), published | Lead X→Y | Error |
|---|---|---|---|---|
| Jyväskylä prior notice: Kauramäki daycare-school, 2026-03-16 | 2026-05-11 | [Hilma 48633](https://www.hankintailmoitukset.fi/fi/public/procedure/29058/enotice/48633/), 2026-05-10 | 55 d | **−1 d** |
| Helsinki prior notice: Kontula daycare new-build, 2026-04-30 | 2026-06-25 | [TED 454264-2026](https://ted.europa.eu/en/notice/-/detail/454264-2026), 2026-07-02 | 63 d | **+7 d** |
| Padasjoki council approves a €10M school, 2026-03-18 | 2026-09-14 | [TED 675031-2026](https://ted.europa.eu/en/notice/-/detail/675031-2026) (PIN), 2026-10-01 | 197 d | +17 d |
| State budget proposal funds Liminka–Oulu double track, 2025-11-20 | 2026-04-19 | [TED 383178-2026](https://ted.europa.eu/en/notice/-/detail/383178-2026) (PIN), 2026-06-04 | 196 d | +46 d |
| State budget proposal funds Main Road 9 Tampere–Orivesi, 2025-11-20 | 2026-03-20 | [TED 325820-2026](https://ted.europa.eu/en/notice/-/detail/325820-2026) (PIN), 2026-05-12 | 173 d | +53 d |
| Same budget proposal: Main Road 4 Vestonmäki–Toivakka, 2025-11-20 | 2026-04-19 | [TED 571615-2026](https://ted.europa.eu/en/notice/-/detail/571615-2026), 2026-08-18 | 271 d | late, +121 d |
| Allmannshofen (Bavaria) wastewater plant upgrade announced, 2025-12-01 | 2026-05-01 | [TED 418425-2026](https://ted.europa.eu/en/notice/-/detail/418425-2026), 2026-06-18 | 199 d | late, +48 d |
| Jämsä health centre gets loan authority, 2026-02-12 | 2026-09-25 | [TED 340804-2026](https://ted.europa.eu/en/notice/-/detail/340804-2026), 2026-05-19 | 96 d | early, −129 d |

**The strongest finding:** one budget proposal of the Finnish government (20 Nov 2025, lvm.fi) led to three real tenders. The system found all three roughly six to nine months ahead.

Full chains for every run, including the misses, are in [`docs/runs/`](runs/README.md).

## 4. Why the results are not made up

- **Real sources only.** A model cannot invent a source. A signal must be a link the search engine returned, or a real TED record ID.
- **No future information.** Code checks every signal date against C, and searches are limited to pages dated before C.
- **Frozen first.** Forecasts are written to disk with a timestamp before the validator reads any tender after C.
- **Two-question match.** Same buyer and same project, both required. Code computes all dates and errors.
- **Checkable.** Every case links to the original source and to the official TED or Hilma notice.

**Disclosed honestly:**
- Prior information notices count as Y and are labelled.
- One validation was re-run on unchanged frozen forecasts after a validator fix.
- One match (Kuopio) is weak: same buyer and need, not the named site.
- Historical runs search today's index, limited by publication date.
- Medical equipment and worldwide runs found no matches (no direct link to purchases, or no tender source outside the EU/EEA, Switzerland and the UK).

## 5. How a supplier wins with it

1. **Pick** a sector, an area (a city, countries or a region) and today's date. The system lists forecasts, each with a buyer, a project, a date window and its evidence.
2. **Qualify** with "Deep analysis": a stronger model reads the forecast and your business profile, and returns the fit, risks, dated next steps and open questions.
3. **Act in the lead time.** For example, Helsinki's Kontula notice (30 Apr) left 63 days before the call (2 Jul). That is time to join the market consultation, line up references and partners, and shape the bid. Budget-driven road and rail signals give six months or more.
4. **Watch.** Save good forecasts to favorites and re-run weekly. Every validated case sharpens the delay estimates.

## 6. Build and reproduce

The stack is TypeScript (Nx monorepo): an Express backend and a React frontend with a live stream and a map. Agents use the Vercel AI SDK through OpenRouter, with Claude Haiku 5.5 per step and Sonnet 5.5 for deep analysis. Data comes from TED Search API v3, the Viran dataset (DuckDB), official websites (SerpAPI) and OpenStreetMap.

```bash
pnpm install && cp .env.example .env   # OPENROUTER_API_KEY, SERPAPI_API_KEY
pnpm nx run backend:pipeline -- --cpv 45 --country FI --as-of 2026-05-01 --official-only
```

More detail: the method is in [`docs/plan.md`](plan.md), the full brief in [`potuzhni-project-brief.md`](../potuzhni-project-brief.md) and the run index in [`docs/runs/README.md`](runs/README.md).
