# POTUZHNI run run-mx1gefws-9066

| Sphere | Domain | Countries | As-of date (C) | Started | Cost |
|---|---|---|---|---|---|
| CPV 45 · Construction work | — | Finland | 2026-05-01 | 2026-11-29 06:24 UTC | $0.0304 |

**Pipeline:** 19 hypotheses → 8 researched → 4 kept → 7 signals (X) → 7 forecasts (Y′, frozen) → 1 hit · 0 early · 1 late · 5 no match · 0 due before C · 0 not due yet · 0 without a tender source.

Rules: signals (X) are published before the as-of date (C) (checked by code against the source); forecasts are saved before any tender after (C) is read; the actual tender (Y) is the first public notice of the matching project (TED or the dataset) after (C).

## Proven cases (2)

### Finnish Transport Infrastructure Agency (Väylävirasto): Construction works for the improvement of Main Road 9 between Tampere and Orivesi (road and motorway construction, bridges, drainage)

- **Hypothesis h9:** The state transport plan or budget funds a new road or motorway bypass project
  - Chain: Parliament approves transport budget or plan → Finnish Transport Infrastructure Agency (Väylävirasto) sets project schedule → Preliminary design and environmental assessment completed → Construction contracts tendered in stages → Bridge and drainage works tendered separately
- **Signal (X)** (x = 2025-11-20): [Government proposes 2026 budget additions including Main Road 9 Tampere–Orivesi](https://lvm.fi/en/-/government-proposes-additions-to-2026-budget-new-transport-infrastructure-projects-and-rail-connections) · Ministry of Transport and Communications (Government of Finland), Tampere–Orivesi, Pirkanmaa
  > Main Road 9 will be improved between Tampere and Orivesi.
  - Researcher: confidence 65%. The government's 2026 budget amendment proposal (November 2025) funds a concrete new road project, Main Road 9 Tampere–Orivesi in Pirkanmaa, with €109M budget authority. That matches the budget-to-funding step of the chain. I did not confirm that the design or tender stage has started, and the Ring Road IV item is only a planning appropriation, so I excluded it.
- **Forecast (Y′)** (frozen 2026-11-29 06:25:48 UTC): Finnish Transport Infrastructure Agency (Väylävirasto) will tender “Construction works for the improvement of Main Road 9 between Tampere and Orivesi (road and motorway construction, bridges, drainage)”
  - Y′ = 2025-11-20 + 150 d (expert median) − 30 d (Budget authority of about €109M proposed in the 2026 budget amendment) = **2026-03-20**, interval 2026-01-04 … 2026-06-03, confidence 23%
  - CPV 45233000, 45221100 · (Y) searched by “Tampere-Orivesi”, “Valtatie 9”, “Orivesi”
  - Place: Tampere, Tampere sub-region, Pirkanmaa (city, geocoded from “Tampere”, 61.4978, 23.7616)
- **Actual tender (Y):** ✅ Hit: [ted:325820-2026](https://ted.europa.eu/en/notice/-/detail/325820-2026) (prior information notice), 2026-05-12, Väylävirasto; Tampereen kaupunki; Kangasala: “Finland – Construction work – Vt 9 Tampere-Orivesi 1. vaihe: markkinainfo”
  - Error (Y) − (Y′) = +53 days · lead from (X): 173 days
  - Judge: The PIN dated 2026-05-12 from Väylävirasto and Tampere/Kangasala announces the Vt 9 Tampere-Orivesi 1. vaihe construction contract, the earliest notice for that project and within the forecast window, while the later call ted:654170-2026 is the same project.

### Finnish Transport Infrastructure Agency (Väylävirasto): Main Road 4 Vestonmäki–Toivakka road construction works, including bridge and drainage works, tendered in stages

- **Hypothesis h9:** The state transport plan or budget funds a new road or motorway bypass project
  - Chain: Parliament approves transport budget or plan → Finnish Transport Infrastructure Agency (Väylävirasto) sets project schedule → Preliminary design and environmental assessment completed → Construction contracts tendered in stages → Bridge and drainage works tendered separately
- **Signal (X)** (x = 2025-11-20): [Main Road 4 Vestonmäki–Toivakka funded in 2026 budget proposal](https://lvm.fi/en/-/government-proposes-additions-to-2026-budget-new-transport-infrastructure-projects-and-rail-connections) · Ministry of Transport and Communications (Government of Finland), Vestonmäki–Toivakka, Central Finland
  > For the Main Road 4, Vestonmäki–Toivakka project, a budget authority of EUR 18 million and an appropriation of EUR 2 million are proposed for 2026.
  - Researcher: confidence 65%. The government's 2026 budget amendment proposal (November 2025) funds a concrete new road project, Main Road 9 Tampere–Orivesi in Pirkanmaa, with €109M budget authority. That matches the budget-to-funding step of the chain. I did not confirm that the design or tender stage has started, and the Ring Road IV item is only a planning appropriation, so I excluded it.
- **Forecast (Y′)** (frozen 2026-11-29 06:25:49 UTC): Finnish Transport Infrastructure Agency (Väylävirasto) will tender “Main Road 4 Vestonmäki–Toivakka road construction works, including bridge and drainage works, tendered in stages”
  - Y′ = 2025-11-20 + 150 d (expert median) + 0 d (Budget authority of EUR 18M and appropriation of EUR 2M proposed for 2026 (budget proposal, not yet enacted as of signal date)) = **2026-04-19**, interval 2026-02-03 … 2026-07-03, confidence 14%
  - CPV 45233200, 45233140 · (Y) searched by “Vestonmäki”, “Toivakka”, “Valtatie 4”
  - Place: Central Finland, Mainland Finland, Finland (region, geocoded from “Central Finland”, 62.6094, 25.5795)
- **Actual tender (Y):** 🟡 Late: [ted:571615-2026](https://ted.europa.eu/en/notice/-/detail/571615-2026) (call for competition), 2026-08-18, Väylävirasto: “Finland – Works for complete or part construction and civil engineering work – Vt 4 Vestonmäen kohta, Joutsa ja Toivakka, ST-urakka, osallistumispyyntö”
  - Error (Y) − (Y′) = +121 days · lead from (X): 271 days
  - Judge: Same buyer (Väylävirasto) and same project, the Vt 4 Vestonmäki (Joutsa/Toivakka) road construction contract, though the notice date of 2026-08-18 falls after the forecast window.

## Kept hypotheses

### h12: A municipality decides to build a new school or daycare to meet forecast population growth

- **Hypothesis h12:** A municipality decides to build a new school or daycare to meet forecast population growth
  - Chain: Population forecast shows demand increase in an area → Council includes school or daycare in investment plan → Site allocated and zoning amended → Design competition or architect contract awarded → Construction and installation tendered
- **Signal (X)** (x = 2025-11-18): [Kirkkonummi council approves Masala daycare project plan](https://www.lansivayla.fi/paikalliset/9008635) · Kirkkonummen kunta, Kirkkonummi
  > Kirkkonummen kunnanvaltuusto hyväksyi maanantaina Masalan alueen uuden päiväkodin hankesuunnitelman. Uusi päiväkoti tarkoittaa noin 9,9 miljoonan euron investointia.
  - Researcher: confidence 55%. I found one concrete dated decision: Kirkkonummi's council approved a project plan for a new Masala daycare (about EUR 9.9M) in November 2025, which is near Helsinki and a growing area. The fetched article does not explicitly tie the decision to population forecasts, and I did not verify a later tender, so the link to the hypothesis is only partly confirmed.
- **Forecast (Y′)** (frozen 2026-11-29 06:25:50 UTC): Kirkkonummen kunta will tender “Construction of a new daycare (päiväkoti) in the Masala area of Kirkkonummi, about EUR 9.9M”
  - Y′ = 2025-11-18 + 150 d (expert median) = **2026-04-17**, interval 2026-02-01 … 2026-07-01, confidence 19%
  - CPV 45214000, 45215200 · (Y) searched by “Masala”, “päiväkoti”, “Kirkkonummi”
  - Place: Kirkkonummi, Helsinki sub-region, Uusimaa (city, geocoded from “Kirkkonummi”, 60.1217, 24.4406)
- **Actual tender (Y):** — No match
  - Judge: None of the notices is the Masala daycare (päiväkoti) construction tender; the construction notices are for Rajakummun hautausmaan huoltorakennus and Pappilan works by Kirkkonummen seurakuntayhtymä (a different buyer), and the Kirkkonummen kunta notices concern IT services.

### h1: A municipality approves a zoning plan (asemakaava) for a new residential district

- **Hypothesis h1:** A municipality approves a zoning plan (asemakaava) for a new residential district
  - Chain: Zoning plan approved by city council → Municipal land allocation or plot sale to developers → Developer building permit (rakennuslupa) granted → Municipality tenders street, park and utility network works for the district → Contractors tender building and installation work
- **Signal (X)** (x = 2026-03-18): [Kerava council approves Eteläisen Jokilaakson asemakaava (2400) and Asemanseutu plan change (2313)](https://www.epressi.com/tiedotteet/kaupungit-ja-kunnat/kaupunginvaltuuston-paatokset-17.3.2026.html) · Keravan kaupunki (Kerava city council), Kerava, Uusimaa
  > Kaupunginvaltuusto päätti hyväksyä Eteläisen Jokilaakson asemakaavan (2400), päivätty 24.2.2026.
  - Researcher: confidence 60%. I found two concrete, dated Finnish cases with a named city and a residential focus. Kerava's council approved the Eteläisen Jokilaakson asemakaava (2400) and the Asemanseutu plan change on 17.3.2026. Naantali ran a 2025 tender for residential plots, with allocation decisions planned for 3.11.2025. Neither source shows the later steps (permits, street tenders), and I could not read the Naantali PDF, so the chain is only partly confirmed.
- **Forecast (Y′)** (frozen 2026-11-29 06:25:50 UTC): Keravan kaupunki will tender “Street, park and utility network construction works for the Eteläisen Jokilaakson residential district in Kerava”
  - Y′ = 2026-03-18 + 270 d (expert median) = **2026-12-13**, interval 2026-08-15 … 2027-04-12, confidence 15%
  - CPV 45233000, 45231300, 45112710 · (Y) searched by “Eteläisen Jokilaakson”, “Asemanseutu”, “Kerava”
  - Place: Kerava, Helsinki sub-region, Uusimaa (city, geocoded from “Kerava”, 60.4032, 25.1012)
- **Actual tender (Y):** — No match
  - Judge: None of the notices is a street, park or utility network construction tender by Keravan kaupunki for the Eteläisen Jokilaakson district; the Keravan city notices concern consultancy frameworks, water-supply materials and similar, not the forecast construction works.

- **Hypothesis h1:** A municipality approves a zoning plan (asemakaava) for a new residential district
  - Chain: Zoning plan approved by city council → Municipal land allocation or plot sale to developers → Developer building permit (rakennuslupa) granted → Municipality tenders street, park and utility network works for the district → Contractors tender building and installation work
- **Signal (X)** (x = 2025-09-15): [Naantali Aurinkotuuli residential area: tender for AO plots (Pyrstötähti 2025)](https://www.naantali.fi/sites/default/files/media/file/Esite_AO-Tontit%20Pyrst%C3%B6t%C3%A4hti%202025.pdf) · Naantalin kaupunki (Naantali city), Naantali, Varsinais-Suomi
  > Tonttien luovutuspäätökset pyritään käsittelemään Naantalin kaupunginhallituksen kokouksessa 3.11.2025.
  - Researcher: confidence 60%. I found two concrete, dated Finnish cases with a named city and a residential focus. Kerava's council approved the Eteläisen Jokilaakson asemakaava (2400) and the Asemanseutu plan change on 17.3.2026. Naantali ran a 2025 tender for residential plots, with allocation decisions planned for 3.11.2025. Neither source shows the later steps (permits, street tenders), and I could not read the Naantali PDF, so the chain is only partly confirmed.
- **Forecast (Y′)** (frozen 2026-11-29 06:25:51 UTC): Naantalin kaupunki (Naantali city) will tender “Street, park and underground utility network construction and earthworks for the Naantali Aurinkotuuli residential district, following the allocation of residential plots”
  - Y′ = 2025-09-15 + 210 d (expert median) − 30 d (Stated allocation decision date of 3.11.2025 at the Naantali city board, which is earlier than the typical allocation-to-tender interval) = **2026-03-14**, interval 2025-12-14 … 2026-06-12, confidence 11%
  - CPV 45233000, 45231300 · (Y) searched by “Aurinkotuuli”, “Pyrstötähti”
  - Place: Naantali, Turku sub-region, Southwest Finland (city, geocoded from “Naantali”, 60.4689, 22.0291)
- **Actual tender (Y):** — No match
  - Judge: None of the notices is from Naantalin kaupunki for the Aurinkotuuli residential district street, park and utility construction; the only Naantali notices are a Luonnonmaa family house extension and framework construction tenders, which are different projects.

### h9: The state transport plan or budget funds a new road or motorway bypass project

- **Hypothesis h9:** The state transport plan or budget funds a new road or motorway bypass project
  - Chain: Parliament approves transport budget or plan → Finnish Transport Infrastructure Agency (Väylävirasto) sets project schedule → Preliminary design and environmental assessment completed → Construction contracts tendered in stages → Bridge and drainage works tendered separately
- **Signal (X)** (x = 2025-11-20): [Government proposes 2026 budget additions including Main Road 9 Tampere–Orivesi](https://lvm.fi/en/-/government-proposes-additions-to-2026-budget-new-transport-infrastructure-projects-and-rail-connections) · Ministry of Transport and Communications (Government of Finland), Tampere–Orivesi, Pirkanmaa
  > Main Road 9 will be improved between Tampere and Orivesi.
  - Researcher: confidence 65%. The government's 2026 budget amendment proposal (November 2025) funds a concrete new road project, Main Road 9 Tampere–Orivesi in Pirkanmaa, with €109M budget authority. That matches the budget-to-funding step of the chain. I did not confirm that the design or tender stage has started, and the Ring Road IV item is only a planning appropriation, so I excluded it.
- **Forecast (Y′)** (frozen 2026-11-29 06:25:48 UTC): Finnish Transport Infrastructure Agency (Väylävirasto) will tender “Construction works for the improvement of Main Road 9 between Tampere and Orivesi (road and motorway construction, bridges, drainage)”
  - Y′ = 2025-11-20 + 150 d (expert median) − 30 d (Budget authority of about €109M proposed in the 2026 budget amendment) = **2026-03-20**, interval 2026-01-04 … 2026-06-03, confidence 23%
  - CPV 45233000, 45221100 · (Y) searched by “Tampere-Orivesi”, “Valtatie 9”, “Orivesi”
  - Place: Tampere, Tampere sub-region, Pirkanmaa (city, geocoded from “Tampere”, 61.4978, 23.7616)
- **Actual tender (Y):** ✅ Hit: [ted:325820-2026](https://ted.europa.eu/en/notice/-/detail/325820-2026) (prior information notice), 2026-05-12, Väylävirasto; Tampereen kaupunki; Kangasala: “Finland – Construction work – Vt 9 Tampere-Orivesi 1. vaihe: markkinainfo”
  - Error (Y) − (Y′) = +53 days · lead from (X): 173 days
  - Judge: The PIN dated 2026-05-12 from Väylävirasto and Tampere/Kangasala announces the Vt 9 Tampere-Orivesi 1. vaihe construction contract, the earliest notice for that project and within the forecast window, while the later call ted:654170-2026 is the same project.

- **Hypothesis h9:** The state transport plan or budget funds a new road or motorway bypass project
  - Chain: Parliament approves transport budget or plan → Finnish Transport Infrastructure Agency (Väylävirasto) sets project schedule → Preliminary design and environmental assessment completed → Construction contracts tendered in stages → Bridge and drainage works tendered separately
- **Signal (X)** (x = 2025-11-20): [Main Road 4 Vestonmäki–Toivakka funded in 2026 budget proposal](https://lvm.fi/en/-/government-proposes-additions-to-2026-budget-new-transport-infrastructure-projects-and-rail-connections) · Ministry of Transport and Communications (Government of Finland), Vestonmäki–Toivakka, Central Finland
  > For the Main Road 4, Vestonmäki–Toivakka project, a budget authority of EUR 18 million and an appropriation of EUR 2 million are proposed for 2026.
  - Researcher: confidence 65%. The government's 2026 budget amendment proposal (November 2025) funds a concrete new road project, Main Road 9 Tampere–Orivesi in Pirkanmaa, with €109M budget authority. That matches the budget-to-funding step of the chain. I did not confirm that the design or tender stage has started, and the Ring Road IV item is only a planning appropriation, so I excluded it.
- **Forecast (Y′)** (frozen 2026-11-29 06:25:49 UTC): Finnish Transport Infrastructure Agency (Väylävirasto) will tender “Main Road 4 Vestonmäki–Toivakka road construction works, including bridge and drainage works, tendered in stages”
  - Y′ = 2025-11-20 + 150 d (expert median) + 0 d (Budget authority of EUR 18M and appropriation of EUR 2M proposed for 2026 (budget proposal, not yet enacted as of signal date)) = **2026-04-19**, interval 2026-02-03 … 2026-07-03, confidence 14%
  - CPV 45233200, 45233140 · (Y) searched by “Vestonmäki”, “Toivakka”, “Valtatie 4”
  - Place: Central Finland, Mainland Finland, Finland (region, geocoded from “Central Finland”, 62.6094, 25.5795)
- **Actual tender (Y):** 🟡 Late: [ted:571615-2026](https://ted.europa.eu/en/notice/-/detail/571615-2026) (call for competition), 2026-08-18, Väylävirasto: “Finland – Works for complete or part construction and civil engineering work – Vt 4 Vestonmäen kohta, Joutsa ja Toivakka, ST-urakka, osallistumispyyntö”
  - Error (Y) − (Y′) = +121 days · lead from (X): 271 days
  - Judge: Same buyer (Väylävirasto) and same project, the Vt 4 Vestonmäki (Joutsa/Toivakka) road construction contract, though the notice date of 2026-08-18 falls after the forecast window.

### h8: Fingrid or a distribution operator gets approval for a new transmission line or substation project

- **Hypothesis h8:** Fingrid or a distribution operator gets approval for a new transmission line or substation project
  - Chain: Energy authority approves grid project or network plan → Environmental impact assessment or zoning procedure completed → Route and land rights secured → Line and substation construction tendered → Civil works and access roads tendered
- **Signal (X)** (x = 2025-11-05): [Fingrid voimajohtohanke Siuntio, yleisötilaisuus ja YVA-menettely](https://www.siuntio.fi/2025/11/05/fingridin-voimajohtohankkeesta-yleisotilaisuus-18-11-siuntiossa/) · Fingrid Oyj, Siuntio, Uusimaa
  > Fingrid tekee päätöksen hankkeen jatkosuunnittelusta ja rakentamisesta YVA-​menettelyn (2025-2026) jälkeen.
  - Researcher: confidence 50%. I found concrete, dated Fingrid grid projects in the EIA stage (Siuntio in Uusimaa, Lieto-Raisio in Varsinais-Suomi), which fit the early part of the chain. None of them shows an approval or route decision yet, and I did not find any Central Ostrobothnia or Kymenlaakso line tied to data centres or wind. The Ullava-Halsua line is excluded because its construction starts in 2026.
- **Forecast (Y′)** (frozen 2026-11-29 06:25:52 UTC): Fingrid Oyj will tender “Overhead transmission line and substation construction works for the Siuntio grid project after the EIA procedure”
  - Y′ = 2025-11-05 + 150 d (expert median) + 75 d (EIA procedure ongoing (2025-2026); Fingrid decision on further design and construction only after EIA) = **2026-06-18**, interval 2026-04-04 … 2026-09-01, confidence 12%
  - CPV 45231000, 45231300 · (Y) searched by “Siuntio”, “Fingrid”
  - Place: Siuntio, Helsinki sub-region, Uusimaa (city, geocoded from “Siuntio”, 60.1390, 24.2265)
- **Actual tender (Y):** — No match
  - Judge: None of the Fingrid notices clearly covers the Siuntio overhead line and substation project; the visible candidates are unrelated sites (Kangasala, Pikkumuola, Hirvisuo, Arkkukallio, Satakunta) or different subjects.

- **Hypothesis h8:** Fingrid or a distribution operator gets approval for a new transmission line or substation project
  - Chain: Energy authority approves grid project or network plan → Environmental impact assessment or zoning procedure completed → Route and land rights secured → Line and substation construction tendered → Civil works and access roads tendered
- **Signal (X)** (x = 2025-10-16): [Lieto-Raisio 400+110 kV voimajohtohanke YVA](https://www.ymparisto.fi/fi/osallistu-ja-vaikuta/ymparistovaikutusten-arviointi/fingrid-oyj-lieto-raisio-400110-kv-voimajohtohanke-lieto-masku-naantali-raisio-rusko-ja-turku) · Fingrid Oyj, Lieto, Raisio, Masku, Naantali, Rusko, Turku (Varsinais-Suomi)
  > Fingrid Oyj suunnittelee 400+110 kilovoltin voimajohtoa Liedon sähköaseman ja uuden Raision sähköaseman ... Julkaistu 16.10.2025 / Päivitetty 23.12.2025 ...
  - Researcher: confidence 50%. I found concrete, dated Fingrid grid projects in the EIA stage (Siuntio in Uusimaa, Lieto-Raisio in Varsinais-Suomi), which fit the early part of the chain. None of them shows an approval or route decision yet, and I did not find any Central Ostrobothnia or Kymenlaakso line tied to data centres or wind. The Ullava-Halsua line is excluded because its construction starts in 2026.
- **Forecast (Y′)** (frozen 2026-11-29 06:25:55 UTC): Fingrid Oyj will tender “Construction of the Lieto-Raisio 400+110 kV overhead transmission line and associated substation works”
  - Y′ = 2025-10-16 + 180 d (expert median) = **2026-04-14**, interval 2026-01-14 … 2026-07-13, confidence 11%
  - CPV 45231000, 45232000 · (Y) searched by “Lieto-Raisio”, “Liedon”, “Raision sähköasema”
  - Place: Lieto, Turku sub-region, Southwest Finland (city, geocoded from “Lieto”, 60.5055, 22.4584)
- **Actual tender (Y):** — No match
  - Judge: None of the Fingrid notices concern the Lieto-Raisio 400+110 kV overhead line; they cover other substations, synchronous compensators, an SVC renewal and a storage building, and the remaining notices come from other buyers.

## Other hypotheses

| | Hypothesis | Prior | Research |
|---|---|---|---|
| h2 | A wellbeing services county (hyvinvointialue) approves an investment decision for a new hospital or health centre | 70% | dropped at 30%: I found no concrete county (hyvinvointialue) investment decision for a new hospital or health centre dated within the window. The closest dated event is the City of Helsinki's Malmi hospital decision, which is a city project rather than a wellbeing county one, so it only partly fits the hypothesis. The county investment-plan document I found could not be read as it is a PDF. |
| h3 | A data centre developer secures a grid connection reservation and land for a large facility | 75% | dropped at 25%: I found no concrete, dated Finnish data-centre grid connection approval, land decision or environmental permit in the target cities within the window. The only related items are general grid-queue news (Fingrid, April 2026) and a Hamina permit-committee item whose text I could not read and which does not name a data centre. Search and read budget was used up before a specific project could be confirmed. |
| h4 | Government or municipal rules tighten requirements for public shelters (suojat) in new buildings | 55% | not researched |
| h5 | Defence Forces or Senate Properties approves a new military base or training facility investment | 60% | not researched |
| h6 | A battery, chemical or bio-product plant receives its environmental permit and final investment decision | 70% | dropped at 15%: My two searches returned no concrete battery, chemical or bio-product plant with a permit or final investment decision in Kokkola, Kemi, Harjavalta, Oulu, Kotka or Lappeenranta. The one permit hit (Kouvola, Elementti Oy) is outside the target cities and not a battery, chemical or bio plant, so I did not use it. The second search hit its limit before I could run the targeted follow-up. |
| h7 | Wind or solar park reaches final investment decision and needs a new power line or substation | 70% | dropped at 40%: Concrete Ostrobothnian wind-park FIDs exist (OX2, 16 Dec 2025), so the X event is real. However, the grid and substation contracts for those parks were already awarded and construction had started, so they fall outside the tender window the hypothesis needs. I found no pending, unawarded substation or line tender in the search results. |
| h10 | A bridge or structure is found to need replacement after an inspection | 70% | not researched |
| h11 | A municipal water utility approves a sewer and stormwater renovation programme after flooding or cloudburst damage | 65% | not researched |
| h13 | Municipal energy company decides to replace coal or gas heating with heat pumps or new district heating pipelines | 70% | not researched |
| h14 | Municipal land sale or land-use agreement (maankäyttösopimus) opens a large mixed-use development | 65% | not researched |
| h15 | A prison or correctional facility expansion is approved | 55% | not researched |
| h16 | Indoor air problem findings lead a state agency or municipality to approve a building remediation programme | 70% | not researched |
| h17 | Public housing subsidy (ARA) approvals trigger rental housing construction in a city | 60% | not researched |
| h18 | Heritage or public building renovation is approved after a grant or condition survey | 55% | not researched |
| h19 | Port or harbour expansion receives funding or permit for quay and dredging works | 60% | not researched |
