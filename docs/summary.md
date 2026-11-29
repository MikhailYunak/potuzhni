# POTUZHNI: summary

**What it does:** it predicts public tenders before they are published, then proves each forecast against the tender that actually appeared.

## Information we use

- **Official procurement records (TED, EU).** Code collects prior information notices (a buyer's announced plans to buy) and contracts that end soon. A model never searches for these.
- **Official websites only.** Government, ministry and municipal pages: council decisions, budgets, investment plans, zoning, permits, grants. Code filters every search result to public bodies' sites and drops news, blogs and social media.
- **Viran dataset and live TED.** Used to check the real tenders after the forecast date, and to measure how long past procurements took.
- **OpenStreetMap.** Turns project places into map points; no coordinates are hard-coded.

## Steps

The input is a sector (CPV), an optional product domain, countries or regions (or the whole world), an optional city, and an **as-of date (C)**.

1. **Generator:** writes 20 hypotheses of events that lead to a tender (e.g. council approves a school → design → permit → construction tender).
2. **Researcher:** finds real, dated instances of those events on official sites published before C. Code rejects any signal without a real source link or with a date on or after C.
3. **Official records:** code pulls TED plans published before C, and a model picks the relevant ones by record ID.
4. **Forecaster:** names the buyer, tender, CPV and place, and computes the forecast date.
5. **Validator:** looks up the real tenders after C and decides whether one is the forecast tender.
6. **Locate:** puts each forecast on a map.
7. **Deep analysis (optional):** a stronger model assesses one forecast against your business profile.

## Runs

We ran **7 documented runs** with C = 2026-05-01, producing **59 forecasts**. They covered Finnish construction, medical equipment, Europe, the whole world, and an official-records-only run. Each run takes 2–3 minutes and costs $0.01–0.04. All runs are listed in [`runs/README.md`](runs/README.md).

## How we forecast

**Y′ = signal date + base delay + adjustments**, with an interval around it. The base delay comes from the first available of:

1. a date the source itself states (e.g. "procurement in 2028");
2. the historical median of earlier cases published before C (e.g. prior notice → call: 56 days, from 20 procedures);
3. an expert milestone table, with lower confidence.

Every forecast shows its formula.

## Results

10 of 59 forecasts matched a real tender: **6 hits** (one of them weak), **2 late**, **2 early**.

| Signal | Real tender | Error |
|---|---|---|
| Jyväskylä announces Kauramäki daycare-school | [Hilma 48633](https://www.hankintailmoitukset.fi/fi/public/procedure/29058/enotice/48633/), call 2026-05-10 | **−1 day** |
| Helsinki announces Kontula daycare | [TED 454264-2026](https://ted.europa.eu/en/notice/-/detail/454264-2026) | **+7 days** |
| Padasjoki council approves €10M school | [TED 675031-2026](https://ted.europa.eu/en/notice/-/detail/675031-2026) | +17 days |
| Budget funds Liminka–Oulu double track | [TED 383178-2026](https://ted.europa.eu/en/notice/-/detail/383178-2026) | +46 days |
| Budget funds Main Road 9 Tampere–Orivesi | [TED 325820-2026](https://ted.europa.eu/en/notice/-/detail/325820-2026) | +53 days |

## Why the results are not made up

- **Real sources only.** A signal must come from a link the search actually returned, or from a real TED record ID. A model cannot invent a source.
- **No future information.** Code checks every signal date against C. Only data published before C is used.
- **Forecasts are frozen first.** Each forecast is saved with a timestamp before any tender after C is read.
- **Strict matching.** A judge model must answer both "same buyer?" and "same project?". Code accepts a match only if both are yes, and computes the dates and the error itself.
- **Public, checkable proof.** Every case links to the original source and to the official TED or Hilma notice. The full chains are in [`runs/`](runs/).
- **Honest labelling.**
  - Prior information notices that count as the tender are marked.
  - One weak match (same buyer and need, but not the named site) is flagged.
  - Unmatched, early and late forecasts are reported, not hidden.
