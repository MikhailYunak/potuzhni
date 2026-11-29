# POTUZHNI runs

Full reports, one per run, written by `pnpm nx run backend:export -- <runId>`.
Each shows the whole chain: hypothesis → dated signal X (quote + link) →
frozen forecast Y′ (formula) → real tender Y after C.

Both runs: sphere CPV 45 (construction work), Finland, as-of date C =
2026-05-01, Haiku 5.5 for every agent, 20 hypotheses of which 8 researched,
16 web searches, about $0.03 per run.

| Run | Hypotheses → kept | Forecasts | Hit | Early | Late | No match |
|---|---|---|---|---|---|---|
| [run-mx1gefws-9066](run-mx1gefws-9066.md) | 19 → 4 | 7 | 1 | 0 | 1 | 5 |
| [run-mx1gpgry-487c](run-mx1gpgry-487c.md) | 20 → 6 | 11 | 2 | 1 | 0 | 8 |

run-mx1gefws-9066 used a 12-month signal window. Its validation was re-run
with the fixed Validator (`replay --frozen --save`): the first pass failed on
one unparsable model answer, and the Validator now takes a project's earliest
notice. The forecasts and their freeze times did not change.
run-mx1gpgry-487c used the 6-month window and the current code throughout.

## Proven cases

| Signal X (before C) | x | Forecast Y′ [interval] | Real tender Y (TED) | y | Verdict |
|---|---|---|---|---|---|
| Government 2026 budget proposal funds Main Road 9 Tampere–Orivesi | 2025-11-20 | 2026-03-20 [01-04 … 06-03] | [325820-2026](https://ted.europa.eu/en/notice/-/detail/325820-2026) Väylävirasto: Vt 9 Tampere–Orivesi 1. vaihe, market info (PIN) | 2026-05-12 | Hit, +53 d |
| Same proposal funds Main Road 4 Vestonmäki–Toivakka | 2025-11-20 | 2026-04-19 [02-03 … 07-03] | [571615-2026](https://ted.europa.eu/en/notice/-/detail/571615-2026) Väylävirasto: Vt 4 Vestonmäen kohta, ST-urakka (call) | 2026-08-18 | Late, +121 d |
| Padasjoki council approves a €10M school project | 2026-03-18 | 2026-09-14 [07-01 … 11-28] | [675031-2026](https://ted.europa.eu/en/notice/-/detail/675031-2026) Padasjoen kunta: Pappilanmäen koulu, contractor survey (PIN) | 2026-10-01 | Hit, +17 d |
| Same budget proposal funds the Liminka–Oulu double track | 2025-11-20 | 2026-04-19 [02-03 … 07-03] | [383178-2026](https://ted.europa.eu/en/notice/-/detail/383178-2026) Väylävirasto: Liminka–Oulu kaksoisraide, market dialogue (PIN) | 2026-06-04 | Hit, +46 d |
| Jämsä social and health centre gets loan authority | 2026-02-12 | 2026-09-25 [07-12 … 12-09] | [340804-2026](https://ted.europa.eu/en/notice/-/detail/340804-2026) Keski-Suomen hyvinvointialue: Jämsän sote-keskus, KVR-urakka (call) | 2026-05-19 | Early, −129 d |

Notes:

- Y is the first public notice of the project after C. A prior information
  notice (PIN: market info, market dialogue, contractor survey) counts and is
  labelled.
- Delays come from the expert milestone table (`config/milestones.ts`), not
  from historical cases, so every forecast is marked `expert` and its
  confidence is lowered. The two misses in timing (+121 d, −129 d) show the
  table is coarse.
- A judge model (Haiku) decides whether a notice is the same project; its
  reason is in each report.
