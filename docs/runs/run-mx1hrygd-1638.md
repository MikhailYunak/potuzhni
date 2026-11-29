# POTUZHNI run run-mx1hrygd-1638

| Sphere | Domain | Countries | As-of date (C) | Started | Cost |
|---|---|---|---|---|---|
| CPV 45 · Construction work | — | Finland | 2026-05-01 | 2026-11-29 07:02 UTC | $0.0257 |

**Pipeline:** 20 hypotheses → 8 researched → 4 kept → 6 signals (X) → 6 forecasts (Y′, frozen) → 1 hit · 0 early · 0 late · 5 no match · 0 due before C · 0 not due yet · 0 without a tender source.

Rules: signals (X) are published before the as-of date (C) (checked by code against the source); forecasts are saved before any tender after (C) is read; the actual tender (Y) is the first public notice of the matching project (TED or the dataset) after (C).

## Proven cases (1)

### Kuopion kaupunki (Kuopio city): Construction of new school and kindergarten buildings and related site works under the Kuopio school and kindergarten network plan, starting with the named sites

- **Hypothesis h4:** A municipality approves a population-driven plan for a new school or kindergarten building
  - Chain: Population forecast shows rising school-age children → Council decides on school network plan and capacity need → Site selected and land allocated → Design consultants appointed and construction tender issued
- **Signal (X)** (x = 2026-02-16): [Kuopio council approves school and kindergarten network plan](https://yle.fi/a/74-20210069) · Kuopion kaupunginvaltuusto, Kuopio
  > Kuopion kaupunginvaltuusto päätti kokouksessaan maanantaina koulujen ja päiväkotien tulevaisuudesta.
  - Researcher: confidence 70%. Kuopio's city council approved a city-wide school and kindergarten network plan on 2026-02-16, naming five new school buildings and three new kindergartens with specific sites (Hatsala, Kettula, Hiltulanlahti, Lippumäki; Haapaniemi, Neulamäki, Inkilänmäki, Pirtti). This fits the council-decision step of the chain, but the source does not show that site allocation or design consultants have been appointed. The sources also do not tie the plan explicitly to population forecasts, and I did not find any Helsinki, Espoo, Vantaa, Tampere, Oulu or Vaasa equivalents within the search budget.
- **Forecast (Y′)** (frozen 2026-11-29 07:04:07 UTC): Kuopion kaupunki (Kuopio city) will tender “Construction of new school and kindergarten buildings and related site works under the Kuopio school and kindergarten network plan, starting with the named sites”
  - Y′ = 2026-02-16 + 150 d (expert median) = **2026-07-16**, interval 2026-05-02 … 2026-09-29, confidence 17%
  - CPV 45214000, 45210000, 45112700 · (Y) searched by “Hatsala”, “Kettula”, “Hiltulanlahti”
  - Place: Kuopio, Kuopio sub-region, North Savo (city, geocoded from “Kuopio”, 62.8925, 27.6784)
- **Actual tender (Y):** ✅ Hit: [ted:386669-2026](https://ted.europa.eu/en/notice/-/detail/386669-2026) (prior information notice), 2026-06-05, Kuopion kaupunki: “Finland – Construction work – Kaarenhovin päiväkodin yhteistoiminnallinen KVR-urakka”
  - Error (Y) − (Y′) = -41 days · lead from (X): 109 days
  - Judge: The Kaarenhovin päiväkodin KVR-urakka PIN from Kuopion kaupunki (2026-06-05) is the earliest notice for a new kindergarten construction project by the same buyer, within the forecast window, and the later call (ted:433981-2026) belongs to the same project.

## Kept hypotheses

### h7: Parliament or the Transport Infrastructure Agency approves funding for a major road or rail project

- **Hypothesis h7:** Parliament or the Transport Infrastructure Agency approves funding for a major road or rail project
  - Chain: State budget or transport investment programme approves project funding → Project enters planning and design phase → Design contracts and environmental impact work awarded → Construction tenders for civil works issued
- **Signal (X)** (x = 2026-02-18): [Valtatie 5 Leppävirta–Kuopio: project moves to construction design](https://vayla.fi/-/valtatie-5-leppavirta-kuopio-valin-uudistus-etenee-valmistelutoita-maastossa-on-tehty-ja-puustonpoistot-kaynnistymassa) · Väylävirasto (Finnish Transport Infrastructure Agency), Leppävirta–Kuopio, Northern Savonia / North Savo
  > Väyläviraston valtatie 5 Leppävirta–Kuopio-hanke etenee kevään aikana Leppävirta–Palokangas-välin osalta rakentamissuunnitteluun.
  - Researcher: confidence 60%. One concrete, dated Väylävirasto announcement (18 Feb 2026) shows a named road project moving from planning into construction design, with the contractor selection planned for spring 2026. The source does not show the funding decision itself, and the tender stage is already close, so it sits late in the chain.
- **Forecast (Y′)** (frozen 2026-11-29 07:04:08 UTC): Väylävirasto (Finnish Transport Infrastructure Agency) will tender “Civil works and road construction contract for the Valtatie 5 Leppävirta–Palokangas section of the Leppävirta–Kuopio road project”
  - Y′ = 2026-02-18 + 132 d (date stated in the source) = **2026-06-30**, interval 2026-04-16 … 2026-09-13, confidence 30%
  - CPV 45233140, 45233000 · (Y) searched by “Leppävirta”, “Palokangas”, “Valtatie 5”
  - Place: Leppävirta, Varkaus sub-region, North Savo (city, geocoded from “Leppävirta”, 62.4917, 27.7881)
- **Actual tender (Y):** — No match
  - Judge: None of the notices concerns Valtatie 5 Leppävirta–Palokangas; the closest Väylävirasto notices are for other road sections (Vt 4, Vt 12, Vt 21, Vt 22, Vt 25, Vt 9), and the remaining notices are from other buyers or unrelated subjects.

### h4: A municipality approves a population-driven plan for a new school or kindergarten building

- **Hypothesis h4:** A municipality approves a population-driven plan for a new school or kindergarten building
  - Chain: Population forecast shows rising school-age children → Council decides on school network plan and capacity need → Site selected and land allocated → Design consultants appointed and construction tender issued
- **Signal (X)** (x = 2026-02-16): [Kuopio council approves school and kindergarten network plan](https://yle.fi/a/74-20210069) · Kuopion kaupunginvaltuusto, Kuopio
  > Kuopion kaupunginvaltuusto päätti kokouksessaan maanantaina koulujen ja päiväkotien tulevaisuudesta.
  - Researcher: confidence 70%. Kuopio's city council approved a city-wide school and kindergarten network plan on 2026-02-16, naming five new school buildings and three new kindergartens with specific sites (Hatsala, Kettula, Hiltulanlahti, Lippumäki; Haapaniemi, Neulamäki, Inkilänmäki, Pirtti). This fits the council-decision step of the chain, but the source does not show that site allocation or design consultants have been appointed. The sources also do not tie the plan explicitly to population forecasts, and I did not find any Helsinki, Espoo, Vantaa, Tampere, Oulu or Vaasa equivalents within the search budget.
- **Forecast (Y′)** (frozen 2026-11-29 07:04:07 UTC): Kuopion kaupunki (Kuopio city) will tender “Construction of new school and kindergarten buildings and related site works under the Kuopio school and kindergarten network plan, starting with the named sites”
  - Y′ = 2026-02-16 + 150 d (expert median) = **2026-07-16**, interval 2026-05-02 … 2026-09-29, confidence 17%
  - CPV 45214000, 45210000, 45112700 · (Y) searched by “Hatsala”, “Kettula”, “Hiltulanlahti”
  - Place: Kuopio, Kuopio sub-region, North Savo (city, geocoded from “Kuopio”, 62.8925, 27.6784)
- **Actual tender (Y):** ✅ Hit: [ted:386669-2026](https://ted.europa.eu/en/notice/-/detail/386669-2026) (prior information notice), 2026-06-05, Kuopion kaupunki: “Finland – Construction work – Kaarenhovin päiväkodin yhteistoiminnallinen KVR-urakka”
  - Error (Y) − (Y′) = -41 days · lead from (X): 109 days
  - Judge: The Kaarenhovin päiväkodin KVR-urakka PIN from Kuopion kaupunki (2026-06-05) is the earliest notice for a new kindergarten construction project by the same buyer, within the forecast window, and the later call (ted:433981-2026) belongs to the same project.

### h5: A large data centre receives a zoning or building permit and grid connection, creating demand for public infrastructure

- **Hypothesis h5:** A large data centre receives a zoning or building permit and grid connection, creating demand for public infrastructure
  - Chain: Data centre zoning or building permit granted → Grid connection agreement signed with transmission operator → Municipality plans road, water and sewer connections to the site → Public infrastructure tender for roads, water mains and substations access
- **Signal (X)** (x = 2026-03-18): [Nurmijärvi council approves Sudentulli zoning enabling data centre](https://www.nurmijarvi.fi/valtuuston-paatokset-18-3-2026-sudentullin-asemakaava-hyvaksyttiin/) · Nurmijärven kunnanvaltuusto, Nurmijärvi (Klaukkala)
  > Sudentullin asemakaava mahdollistaa datakeskuksen sijoittumisen Klaukkalan pohjoisosaan Sudentullin alueelle.
  - Researcher: confidence 60%. I found concrete, dated zoning decisions for data centres with a named municipality, which is the first link of the chain. None are in the listed cities, and I found no grid agreement or road/water tender, so the later links are unconfirmed.
- **Forecast (Y′)** (frozen 2026-11-29 07:04:06 UTC): Nurmijärven kunta (Nurmijärvi municipality) will tender “Public infrastructure construction for roads, water and sewer connections serving the Sudentulli data centre area in Klaukkala”
  - Y′ = 2026-03-18 + 270 d (expert median) = **2026-12-13**, interval 2026-08-15 … 2027-04-12, confidence 11%
  - CPV 45233000, 45232400 · (Y) searched by “Sudentulli”, “Klaukkala”, “Sudentullin”
  - Place: Klaukkala, Nurmijärvi, Helsinki sub-region (city, geocoded from “Nurmijärvi (Klaukkala)”, 60.3793, 24.7545)
- **Actual tender (Y):** — No match
  - Judge: None of the notices concern public infrastructure construction for roads, water and sewer connections at the Sudentulli data centre area; the Nurmijärvi notices are a project bank for municipal construction sites and school transport, and the Uusimaa road PIN is from a different buyer for a road design project.

- **Hypothesis h5:** A large data centre receives a zoning or building permit and grid connection, creating demand for public infrastructure
  - Chain: Data centre zoning or building permit granted → Grid connection agreement signed with transmission operator → Municipality plans road, water and sewer connections to the site → Public infrastructure tender for roads, water mains and substations access
- **Signal (X)** (x = 2025-11-11): [Harjavalta data centre detailed plan proposal](https://www.harjavalta.fi/wp-content/uploads/2025/11/Kaavaselostus_Datakeskuksen_AK_Ehdotus_2025-11-11.pdf) · Harjavallan kaupunki, Harjavalta (Pori region)
  > Vesi- ja viemäriverkosto ulottuu suunnittelualueen läheisyyteen.
  - Researcher: confidence 60%. I found concrete, dated zoning decisions for data centres with a named municipality, which is the first link of the chain. None are in the listed cities, and I found no grid agreement or road/water tender, so the later links are unconfirmed.
- **Forecast (Y′)** (frozen 2026-11-29 07:04:05 UTC): Harjavallan kaupunki will tender “Road, water main and sewer connections to the Harjavalta data centre site (public infrastructure works)”
  - Y′ = 2025-11-11 + 270 d (expert median) = **2026-08-08**, interval 2026-04-10 … 2026-12-06, confidence 11%
  - CPV 45233000, 45231000 · (Y) searched by “Harjavalta”, “datakeskus”
  - Place: Harjavalta, Pori sub-region, Satakunta (city, geocoded from “Harjavalta (Pori region)”, 61.3125, 22.1357)
- **Actual tender (Y):** — No match
  - Judge: None of the notices concern road, water main and sewer connections for the Harjavalta data centre site; the matching notices are furniture and cleaning product framework purchases unrelated to the forecast infrastructure works.

- **Hypothesis h5:** A large data centre receives a zoning or building permit and grid connection, creating demand for public infrastructure
  - Chain: Data centre zoning or building permit granted → Grid connection agreement signed with transmission operator → Municipality plans road, water and sewer connections to the site → Public infrastructure tender for roads, water mains and substations access
- **Signal (X)** (x = 2026-02-11): [Nivala Uusnivala detailed plan for data centre and power storage](https://www.nivala.fi/sites/default/files/tiedostot/Asuminen%20ja%20ymp%C3%A4rist%C3%B6/Kaavoitus/Uusnivala_ak_kaavaselostus.pdf) · Nivalan kaupunki, Nivala
  > Asemakaavoitettavalle alueelle on osoitettu pääosin yhdyskuntateknisen huollon korttelialuetta, jolle datakeskus oheistoimintoineen sekä sähkövarastot voidaan ...
  - Researcher: confidence 60%. I found concrete, dated zoning decisions for data centres with a named municipality, which is the first link of the chain. None are in the listed cities, and I found no grid agreement or road/water tender, so the later links are unconfirmed.
- **Forecast (Y′)** (frozen 2026-11-29 07:04:10 UTC): Nivalan kaupunki will tender “Road, water main and sewer connections and earthworks serving the Uusnivala data centre site in Nivala”
  - Y′ = 2026-02-11 + 270 d (expert median) = **2026-11-08**, interval 2026-07-11 … 2027-03-08, confidence 8%
  - CPV 45233000, 45232400, 45231000 · (Y) searched by “Uusnivala”, “Nivala”
  - Place: Nivala, Nivala-Haapajärvi sub-region, North Ostrobothnia (city, geocoded from “Nivala”, 63.9290, 24.9613)
- **Actual tender (Y):** — No match
  - Judge: None of the three notices is from Nivalan kaupunki or concerns road, water main, sewer or earthworks for the Uusnivala data centre site; they cover refuse transport, agricultural substitute services and guard services from different buyers.

### h8: State budget or Senate Properties approves a maintenance backlog programme for state-owned buildings

- **Hypothesis h8:** State budget or Senate Properties approves a maintenance backlog programme for state-owned buildings
  - Chain: Budget allocates funds for building maintenance backlog → Senate Properties prioritises buildings for renovation → Condition surveys and design commissions → Renovation and technical system tenders issued
- **Signal (X)** (x = 2025-11-17): [Vanha Vaasan sairaala F- ja T-rakennusten perusparannus ja vuokravaltuus](https://valtioneuvosto.fi/delegate/file/205912) · Senaatti-kiinteistöt / Vanhan Vaasan sairaala, Vaasa
  > Vanhan Vaasan sairaala ja Senaatti-kiinteistöt ovat yhdessä todenneet F- ja T-rakennusten tarvitsevan perusparannuksia ja käyttötarkoituksenmuutoksia.
  - Researcher: confidence 50%. I found one dated, named Senaatti-linked decision that fits the early part of the chain: renovation needs for the F and T buildings in Vaasa, with a rental-authorisation request to the government. It is still vague on funding and timing, and I could not read the full document, so the quote comes from the search snippet only. The Oopperatalo renovation was already procured, so it does not qualify.
- **Forecast (Y′)** (frozen 2026-11-29 07:04:08 UTC): Senaatti-kiinteistöt will tender “Perusparannus of F- and T-buildings at Vanha Vaasan sairaala, Vaasa (building renovation, technical systems, facade and roof works)”
  - Y′ = 2025-11-17 + 180 d (expert median) = **2026-05-16**, interval 2026-02-15 … 2026-08-14, confidence 11%
  - CPV 45454000, 45262700 · (Y) searched by “Vanha Vaasan sairaala”, “Vaasa”, “perusparannus”
  - Place: Vaasa, Vaasa sub-region, Ostrobothnia (city, geocoded from “Vaasa”, 63.0958, 21.6159)
- **Actual tender (Y):** — No match
  - Judge: No notice covers the F- and T-buildings renovation at Vanha Vaasan sairaala; the only Vanha Vaasan notice is an IT patient-information-system service tender, a different subject.

## Other hypotheses

| | Hypothesis | Prior | Research |
|---|---|---|---|
| h1 | A municipal council approves a detailed zoning plan for a new residential district on previously undeveloped land | 85% | dropped at 30%: Only one candidate surfaced and it is unverified: the Järvenpää Terhola residential plan is described as approved by the council, but the approval date it cites (18.5.2026) falls after today, and the page text could not be read. The Rovaniemi Printtivaara plan is only a draft, and the Helsinki satamatunnel plan is not residential, so neither counts. |
| h2 | The state or the Finnish Defence Forces approves additional funding for fortifications, shelters or infrastructure on the eastern border | 80% | dropped at 20%: Both searches returned nothing relevant to a dated, concrete eastern-border construction decision from November 2025 to April 2026. The only dated hit was a generic Senate Properties-related eduskunta document with no named eastern-border site, so there is no verifiable signal for h2. |
| h3 | A wellbeing services county decides to build a new hospital, health centre or major renovation of a hospital | 80% | dropped at 25%: I found one concrete, dated Finnish hospital-type project (Etelä-Karjala wellbeing county's Kahilanniemi campus, €90.3m), but it is already past the early chain stages and into contractor selection, with construction due to start in autumn 2026, so it is excluded. The Länsi-Pohja Yle item is about cutting services, not a building investment, and no qualifying new decision on a hospital or health centre over €20m was found in the two searches. |
| h6 | A battery, lithium or other industrial plant investment decision triggers municipal and state infrastructure works | 70% | dropped at 15%: Both searches returned errors (one with no results, then the search limit was reached), so I found no dated Finnish battery, lithium or metals investment decisions or related municipal infrastructure decisions from Nov 2025 to Apr 2026. This is a gap in my search, not evidence that no such events exist. |
| h9 | A municipal water utility or ELY Centre tightens wastewater permits, forcing treatment plant upgrades | 70% | not researched |
| h10 | Storm, flood or landslide damage prompts emergency repair decisions for roads, bridges or public buildings | 60% | not researched |
| h11 | A municipal or university campus master plan is approved with funding for new academic buildings | 65% | not researched |
| h12 | A defence or aviation base expansion decision creates new facilities for aircraft or training | 65% | not researched |
| h13 | Government or a municipality announces a rural fibre or telecom civil works grant | 60% | not researched |
| h14 | A municipal bridge or structure inspection finds damage that requires repair or replacement | 65% | not researched |
| h15 | A municipal housing company or the state housing fund (ARA) approves financing for new rental housing or renovation | 70% | not researched |
| h16 | A municipal or state energy efficiency programme or audit leads to decisions on public building retrofits | 65% | not researched |
| h17 | A prison or justice facility expansion decision adds new cell capacity | 60% | not researched |
| h18 | A port or harbour investment decision leads to quay, dredging and terminal construction | 65% | not researched |
| h19 | A heritage restoration grant or state heritage decision funds the restoration of a public building or monument | 55% | not researched |
| h20 | Metsähallitus or a municipality approves construction of visitor and nature infrastructure after a tourism or park plan | 50% | not researched |
