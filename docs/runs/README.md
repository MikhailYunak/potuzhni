# POTUZHNI runs

Full reports, one per run, written by `pnpm nx run backend:export -- <runId>`.
Each shows the whole chain: hypothesis → dated signal X (quote + link) →
frozen forecast Y′ (formula) → real tender Y after C.

Every run: as-of date C = 2026-05-01, Haiku 5.5 for every agent, 20
hypotheses of which 8 researched, 16 web searches, $0.02–0.03 per run.
Finland unless the table says otherwise.

| Run | Sphere | Hypotheses → kept | Forecasts | Hit | Early | Late | No match |
|---|---|---|---|---|---|---|---|
| [run-mx1gefws-9066](run-mx1gefws-9066.md) | 45 Construction work | 19 → 4 | 7 | 1 | 0 | 1 | 5 |
| [run-mx1gpgry-487c](run-mx1gpgry-487c.md) | 45 Construction work | 20 → 6 | 11 | 2 | 1 | 0 | 8 |
| [run-mx1h04l4-ec44](run-mx1h04l4-ec44.md) | 33 Medical equipment | 20 → 3 | 4 | 0 | 0 | 0 | 4 |
| [run-mx1hrygd-1638](run-mx1hrygd-1638.md) | 45 Construction work | 20 → 4 | 6 | 1* | 0 | 0 | 5 |
| [run-mx1jth0p-4e3a](run-mx1jth0p-4e3a.md) | 45 Construction work, **whole world** | 20 → 5 | 10 | 0 | 0 | 0 | 5 (+3 no tender source, 2 not due) |
| [run-mx1ooprx-3a1a](run-mx1ooprx-3a1a.md) | 45 Construction work, **Europe** | 20 → 8 | 15 | 0 | 0 | 1 | 13 (+1 due before C) |
| [run-mx1pxkqu-63f6](run-mx1pxkqu-63f6.md) | 45 Construction work, **official records only** | 20 TED records → 6 picked | 6 | 2 | 1 | 0 | 2 (+1 due before C) |

\* weak match, see the Kuopio case below.

run-mx1gefws-9066 used a 12-month signal window. Its validation was re-run
with the fixed Validator (`replay --frozen --save`): the first pass failed on
one unparsable model answer, and the Validator now takes a project's earliest
notice. The forecasts and their freeze times did not change.
run-mx1gpgry-487c used the 6-month window and the current code throughout.
run-mx1h04l4-ec44 (medical equipment) found no match: medical purchases follow
signals less directly (a planned surgical robot was scheduled for 2028 in the
signal itself; vaccine programme changes go through national procurement), so
construction-type spheres, where a decision leads to a works tender, suit the
method best.
run-mx1hrygd-1638 was started from the web UI (screenshots below) with the
current code, including forecasts from dates stated in the source.
run-mx1jth0p-4e3a searched the whole world: Google without a country found
signals mostly in the US, Ireland, the UK, Spain and Portugal. Three US
projects cannot be checked (TED covers the EU/EEA, Switzerland and the UK),
two are not due yet, and the five European ones found no matching tender;
three of those name a whole country's programme rather than one buyer.
Worldwide runs are good for discovery; checking needs a tender source for
the country. One validation was re-run on the frozen forecasts after it hit
the judge's output limit.
run-mx1pxkqu-63f6 used only official records, no web search: code collected 20
TED prior information notices published in Finland in the year before C, a
model picked the 6 most relevant by id, and the forecasts used the historical
prior notice → call delay (median 56 days from 20 earlier procedures). Two
hits landed within a week of the forecast (Kontula daycare +7 d, Kauramäki
daycare-school −1 d) for $0.0075.
run-mx1ooprx-3a1a searched Europe country by country in local languages
(German, Polish, Italian, Spanish, Czech, Dutch, French queries with
Google's country setting): all 8 researched hypotheses were kept, with 15
signals in Germany, Poland, Italy, Spain and Austria. One matched a real
tender in Germany, 48 days after the forecast.

## Proven cases

| Signal X (before C) | x | Forecast Y′ [interval] | Real tender Y (TED) | y | Verdict |
|---|---|---|---|---|---|
| Government 2026 budget proposal funds Main Road 9 Tampere–Orivesi | 2025-11-20 | 2026-03-20 [01-04 … 06-03] | [325820-2026](https://ted.europa.eu/en/notice/-/detail/325820-2026) Väylävirasto: Vt 9 Tampere–Orivesi 1. vaihe, market info (PIN) | 2026-05-12 | Hit, +53 d |
| Same proposal funds Main Road 4 Vestonmäki–Toivakka | 2025-11-20 | 2026-04-19 [02-03 … 07-03] | [571615-2026](https://ted.europa.eu/en/notice/-/detail/571615-2026) Väylävirasto: Vt 4 Vestonmäen kohta, ST-urakka (call) | 2026-08-18 | Late, +121 d |
| Padasjoki council approves a €10M school project | 2026-03-18 | 2026-09-14 [07-01 … 11-28] | [675031-2026](https://ted.europa.eu/en/notice/-/detail/675031-2026) Padasjoen kunta: Pappilanmäen koulu, contractor survey (PIN) | 2026-10-01 | Hit, +17 d |
| Same budget proposal funds the Liminka–Oulu double track | 2025-11-20 | 2026-04-19 [02-03 … 07-03] | [383178-2026](https://ted.europa.eu/en/notice/-/detail/383178-2026) Väylävirasto: Liminka–Oulu kaksoisraide, market dialogue (PIN) | 2026-06-04 | Hit, +46 d |
| Jämsä social and health centre gets loan authority | 2026-02-12 | 2026-09-25 [07-12 … 12-09] | [340804-2026](https://ted.europa.eu/en/notice/-/detail/340804-2026) Keski-Suomen hyvinvointialue: Jämsän sote-keskus, KVR-urakka (call) | 2026-05-19 | Early, −129 d |
| Allmannshofen (Bavaria) wastewater plant renovation and upgrade announced (Abwasserzweckverband Donnsberggruppe) | 2025-12-01 | 2026-05-01 [03-17 … 06-15] | [418425-2026](https://ted.europa.eu/en/notice/-/detail/418425-2026) AZV Donnsberggruppe: Ertüchtigung / Erweiterung Kläranlage, Elektrotechnik (call) | 2026-06-18 | Late, +48 d |
| Helsinki prior information notice: Kontula daycare replacement new-build, whole contract (official record) | 2026-04-30 | 2026-06-25 [05-26 … 07-25] | [454264-2026](https://ted.europa.eu/en/notice/-/detail/454264-2026) Helsingin kaupunki: Kontulan päiväkoti, kokonaisurakka (call) | 2026-07-02 | Hit, +7 d |
| Jyväskylä prior information notice: Kauramäki daycare-school and gym (official record) | 2026-03-16 | 2026-05-11 [04-11 … 06-10] | [Hilma 48633](https://www.hankintailmoitukset.fi/fi/public/procedure/29058/enotice/48633/) Jyväskylän kaupunki: Kauramäen päiväkotikoulu, KVR-urakka (call) | 2026-05-10 | Hit, −1 d |
| Kuopio council approves its school and kindergarten network plan | 2026-02-16 | 2026-07-16 [05-02 … 09-29] | [386669-2026](https://ted.europa.eu/en/notice/-/detail/386669-2026) Kuopion kaupunki: Kaarenhovin päiväkoti, KVR-urakka (PIN) | 2026-06-05 | Hit*, −41 d |

\* Weak: the judge accepted a new kindergarten by the same buyer, but the plan
names other kindergarten sites (Haapaniemi, Neulamäki, Inkilänmäki, Pirtti),
not Kaarenhovi. Count it as a match of the buyer and need, not of the project.

Notes:

- Y is the first public notice of the project after C. A prior information
  notice (PIN: market info, market dialogue, contractor survey) counts and is
  labelled.
- These runs took their delays from the expert milestone table
  (`config/milestones.ts`): no validated case had a Y before their C, so every
  forecast is marked `expert` and its confidence is lowered. The two misses in
  timing (+121 d, −129 d) show the table is coarse.
- Since commit 7f2cfdc the Forecaster learns from these cases: a run with a
  later C uses the validated cases whose Y came before it (at least 3 of the
  same event kind). For C = 2026-09-01, funding decisions get a historical
  median of 185 days from 4 cases instead of the expert 150.
- A judge model (Haiku) decides whether a notice is the same project; its
  reason is in each report.

## Screenshots

| Live run | Finished run | Run report | Map |
|---|---|---|---|
| ![Live run](../screenshots/1-live-run.png) | ![Finished run](../screenshots/2-run-finished.png) | ![Run report](../screenshots/3-report.png) | ![Map](../screenshots/4-map.png) |

![Worldwide run](../screenshots/5-world-map.png)

1. The run streams step by step (AI SDK UI message stream): the Generator's
   hypotheses appear first, then each researched one with its verdict.
2. The finished run of run-mx1hrygd-1638, kept hypotheses only.
3. The report of run-mx1gpgry-487c: the Padasjoki chain, signal X → frozen
   forecast Y′ with its formula → the real TED notice Y (hit, +17 days).
4. The map of the same run: every forecast at its project's place, coloured by
   verdict; "Show on map" flies to Padasjoki and opens the whole chain. Places
   are geocoded from the names in the run (OpenStreetMap Nominatim, cached),
   with the precision shown: site, city, approx. region or country only.
