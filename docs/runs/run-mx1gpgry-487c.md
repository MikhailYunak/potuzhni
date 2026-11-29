# POTUZHNI run run-mx1gpgry-487c

| Sphere | Domain | Countries | As-of date (C) | Started | Cost |
|---|---|---|---|---|---|
| CPV 45 · Construction work | — | Finland | 2026-05-01 | 2026-11-29 06:32 UTC | $0.0310 |

**Pipeline:** 20 hypotheses → 8 researched → 6 kept → 11 signals (X) → 11 forecasts (Y′, frozen) → 2 hit · 1 early · 0 late · 8 no match · 0 due before C · 0 not due yet · 0 without a tender source.

Rules: signals (X) are published before the as-of date (C) (checked by code against the source); forecasts are saved before any tender after (C) is read; the actual tender (Y) is the first public notice of the matching project (TED or the dataset) after (C).

## Proven cases (3)

### Padasjoen kunta: Pappilanmäen koulurakennuksen purkaminen ja uuden yhtenäiskoulu-, lukio- ja liikuntatilarakennuksen rakentaminen

- **Hypothesis h5:** A Finnish municipality or wellbeing services county decides to replace or merge schools or daycare centres
  - Chain: Council approves school network plan or new building need assessment → Feasibility study and architectural competition are commissioned → Site and zoning decision for new school is taken → Design consultants and general contractors are procured → Construction and fit-out tenders are issued
- **Signal (X)** (x = 2026-03-18): [Padasjoki council approves 10 M€ school project](https://yle.fi/a/74-20215811) · Padasjoen kunnanvaltuusto, Padasjoki, Päijät-Häme
  > Pappilanmäen koulurakennus purettaisiin ja tilalle rakennettaisiin uusi rakennus yhtenäiskoululle, lukiolle ja liikuntatiloille. Kustannusarvio on 10 miljoonaa euroa.
  - Researcher: confidence 70%. Two concrete, dated Finnish council decisions in the window name a municipality and a new school building: Padasjoki (March 2026, 10 M€ new school building, with detailed plans still to come) and Evijärvi (November 2025, investment programme for a new school/library building). Padasjoki fits the early chain stages best, while Evijärvi may already be past design and tendering, so the fit is not certain.
- **Forecast (Y′)** (frozen 2026-11-29 06:34:05 UTC): Padasjoen kunta will tender “Pappilanmäen koulurakennuksen purkaminen ja uuden yhtenäiskoulu-, lukio- ja liikuntatilarakennuksen rakentaminen”
  - Y′ = 2026-03-18 + 150 d (expert median) + 30 d (Council approved 10 M€ cost estimate, detailed plans still to come) = **2026-09-14**, interval 2026-07-01 … 2026-11-28, confidence 22%
  - CPV 45214200, 45262000 · (Y) searched by “Pappilanmäki”, “Padasjoki”, “yhtenäiskoulu”
  - Place: Padasjoki, Lahti sub-region, Päijät-Häme (city, geocoded from “Padasjoki”, 61.3513, 25.2786)
- **Actual tender (Y):** ✅ Hit: [ted:FI:675031-2026](https://ted.europa.eu/en/notice/-/detail/675031-2026) (prior information notice), 2026-10-01, Padasjoen kunta: “Suomi – Rakennustyöt – Markkinavuoropuhelu/ Urakoitsija kartoitus /Padasjoen Polku /Pappilanmäen koulu”
  - Error (Y) − (Y′) = +17 days · lead from (X): 197 days
  - Judge: The PIN from Padasjoen kunta concerns the new Pappilanmäen koulu under the same Padasjoen Polku project, and it falls within the forecast window, so it is the earliest matching public notice.

### Keski-Suomen hyvinvointialue (Keski-Suomi wellbeing services county): Construction of the new social and health centre (sotekeskus) in Jämsä, including building works and medical ventilation and gas systems

- **Hypothesis h6:** A wellbeing services county approves investment in a new health centre or hospital wing
  - Chain: Wellbeing services county board approves investment plan → Site selection and land purchase for health centre → Architectural design and building permit → Construction tenders for building and medical gas or ventilation systems
- **Signal (X)** (x = 2026-02-12): [Jämsä new social and health centre (sotekeskus) with loan authority](https://yle.fi/a/74-20209876) · Keski-Suomen hyvinvointialue (Keski-Suomi wellbeing services county), Jämsä, Keski-Suomi
  > Yli 34 miljoonaa euroa maksava rakennus on hyvinvointialueen suurin yksittäinen investointi, ja se rahoitetaan kokonaan lainarahalla.
  - Researcher: confidence 70%. Found one concrete, dated Finnish case: Keski-Suomen hyvinvointialue approved an investment plan for 2026–2029 in December 2025, and in February 2026 Yle reported a named new social and health centre in Jämsä (over €34M, loan-funded, on a named site, the former Seppola school plot leased from the city). It is not yet a tender, but the plan still needed ministry approval and the design was still at the zoning-change stage. I did not check for construction tenders.
- **Forecast (Y′)** (frozen 2026-11-29 06:34:09 UTC): Keski-Suomen hyvinvointialue (Keski-Suomi wellbeing services county) will tender “Construction of the new social and health centre (sotekeskus) in Jämsä, including building works and medical ventilation and gas systems”
  - Y′ = 2026-02-12 + 150 d (expert median) − 30 d (Loan funding authorised for the full project (over €34M, wholly loan-financed)) + 75 d (Design still at zoning-change stage and ministry approval still pending) + 60 d (Site is a leased former school plot from the city, not yet owned land) = **2026-09-25**, interval 2026-07-12 … 2026-12-09, confidence 22%
  - CPV 45215100, 45215110 · (Y) searched by “Jämsä”, “sotekeskus”, “Seppola”
  - Place: Jämsä, Jämsä sub-region, Central Finland (city, geocoded from “Jämsä”, 61.8638, 25.1897)
- **Actual tender (Y):** 🟡 Early: [ted:340804-2026](https://ted.europa.eu/en/notice/-/detail/340804-2026) (call for competition), 2026-05-19, Keski-Suomen hyvinvointialue/Tilapalvelut: “Finland – Construction work – Jämsän sosiaali- ja terveyskeskus, KVR-urakka”
  - Error (Y) − (Y′) = -129 days · lead from (X): 96 days
  - Judge: The earliest notice from the same buyer (Keski-Suomen hyvinvointialue/Tilapalvelut) for the Jämsä social and health centre construction project is ted:340804-2026, published 2026-05-19, and the later ted:384395-2026 repeats the same project.

### Väylävirasto (Finnish Transport Infrastructure Agency): Construction works for the Liminka–Oulu railway double track

- **Hypothesis h10:** State or municipal approval of a new rail or tramway project for a metropolitan area
  - Chain: Government budget or transport plan includes rail project → Transport Agency commissions design and environmental impact assessment → Land and permit decisions are taken → Tenders for civil engineering, track and station works are issued
- **Signal (X)** (x = 2025-11-20): [Government budget proposal adds funding for Liminka–Oulu double track](https://lvm.fi/en/-/government-proposes-additions-to-2026-budget-new-transport-infrastructure-projects-and-rail-connections) · Liikenne- ja viestintäministeriö (Ministry of Transport and Communications), Oulu region, Finland
  > A budget authority of EUR 199 million and an appropriation of EUR 10 million are proposed for the Liminka–Oulu double track for 2026.
  - Researcher: confidence 50%. Several dated, named approvals of metro-area rail in the window, but the Vantaa tram is already in construction through its alliance, so its tender stage has likely passed. The Turku tram decision is still pending and conditional on state aid, and the Liminka–Oulu line is a national budget item outside a metro area.
- **Forecast (Y′)** (frozen 2026-11-29 06:34:13 UTC): Väylävirasto (Finnish Transport Infrastructure Agency) will tender “Construction works for the Liminka–Oulu railway double track”
  - Y′ = 2025-11-20 + 150 d (expert median) = **2026-04-19**, interval 2026-02-03 … 2026-07-03, confidence 12%
  - CPV 45234115, 45234000 · (Y) searched by “Liminka”, “Oulu”, “kaksoisraide”
  - Place: Oulu, Oulu sub-region, North Ostrobothnia (city, geocoded from “Oulu region”, 65.0118, 25.4702)
- **Actual tender (Y):** ✅ Hit: [ted:383178-2026](https://ted.europa.eu/en/notice/-/detail/383178-2026) (prior information notice), 2026-06-04, Väylävirasto: “Finland – Railway construction works – Kutsu markkinavuoropuheluun, Ratahanke Liminka-Oulu kaksoisraide”
  - Error (Y) − (Y′) = +46 days · lead from (X): 196 days
  - Judge: This PIN from Väylävirasto announces market dialogue on the future design and construction contracts for the Liminka–Oulu double track, and it is the earliest notice for that project (dated 2026-06-04, before the 2026-09-08 call).

## Kept hypotheses

### h5: A Finnish municipality or wellbeing services county decides to replace or merge schools or daycare centres

- **Hypothesis h5:** A Finnish municipality or wellbeing services county decides to replace or merge schools or daycare centres
  - Chain: Council approves school network plan or new building need assessment → Feasibility study and architectural competition are commissioned → Site and zoning decision for new school is taken → Design consultants and general contractors are procured → Construction and fit-out tenders are issued
- **Signal (X)** (x = 2026-03-18): [Padasjoki council approves 10 M€ school project](https://yle.fi/a/74-20215811) · Padasjoen kunnanvaltuusto, Padasjoki, Päijät-Häme
  > Pappilanmäen koulurakennus purettaisiin ja tilalle rakennettaisiin uusi rakennus yhtenäiskoululle, lukiolle ja liikuntatiloille. Kustannusarvio on 10 miljoonaa euroa.
  - Researcher: confidence 70%. Two concrete, dated Finnish council decisions in the window name a municipality and a new school building: Padasjoki (March 2026, 10 M€ new school building, with detailed plans still to come) and Evijärvi (November 2025, investment programme for a new school/library building). Padasjoki fits the early chain stages best, while Evijärvi may already be past design and tendering, so the fit is not certain.
- **Forecast (Y′)** (frozen 2026-11-29 06:34:05 UTC): Padasjoen kunta will tender “Pappilanmäen koulurakennuksen purkaminen ja uuden yhtenäiskoulu-, lukio- ja liikuntatilarakennuksen rakentaminen”
  - Y′ = 2026-03-18 + 150 d (expert median) + 30 d (Council approved 10 M€ cost estimate, detailed plans still to come) = **2026-09-14**, interval 2026-07-01 … 2026-11-28, confidence 22%
  - CPV 45214200, 45262000 · (Y) searched by “Pappilanmäki”, “Padasjoki”, “yhtenäiskoulu”
  - Place: Padasjoki, Lahti sub-region, Päijät-Häme (city, geocoded from “Padasjoki”, 61.3513, 25.2786)
- **Actual tender (Y):** ✅ Hit: [ted:FI:675031-2026](https://ted.europa.eu/en/notice/-/detail/675031-2026) (prior information notice), 2026-10-01, Padasjoen kunta: “Suomi – Rakennustyöt – Markkinavuoropuhelu/ Urakoitsija kartoitus /Padasjoen Polku /Pappilanmäen koulu”
  - Error (Y) − (Y′) = +17 days · lead from (X): 197 days
  - Judge: The PIN from Padasjoen kunta concerns the new Pappilanmäen koulu under the same Padasjoen Polku project, and it falls within the forecast window, so it is the earliest matching public notice.

- **Hypothesis h5:** A Finnish municipality or wellbeing services county decides to replace or merge schools or daycare centres
  - Chain: Council approves school network plan or new building need assessment → Feasibility study and architectural competition are commissioned → Site and zoning decision for new school is taken → Design consultants and general contractors are procured → Construction and fit-out tenders are issued
- **Signal (X)** (x = 2025-11-12): [Evijärvi approves investment programme for new school/library building](https://www.evijarvi.fi/kunta-ja-paatoksenteko/uutisia/1032-koulu-kirjastorakennuksen-investointiohjelma-vuosille-2026-2027) · Evijärven kunnanvaltuusto, Evijärvi, Keski-Pohjanmaa
  > Kokouksessa on hyväksytty investointiohjelma, jossa on uuden koulu/kirjastorakennuksen rakentamisen kustannukset vuosille 2026-2027!
  - Researcher: confidence 70%. Two concrete, dated Finnish council decisions in the window name a municipality and a new school building: Padasjoki (March 2026, 10 M€ new school building, with detailed plans still to come) and Evijärvi (November 2025, investment programme for a new school/library building). Padasjoki fits the early chain stages best, while Evijärvi may already be past design and tendering, so the fit is not certain.
- **Forecast (Y′)** (frozen 2026-11-29 06:34:05 UTC): Evijärven kunta will tender “Construction contract for new school and library building in Evijärvi (Keski-Pohjanmaa)”
  - Y′ = 2025-11-12 + 150 d (expert median) − 30 d (Investment programme for 2026-2027 approved by council, costs of new school/library building budgeted) = **2026-03-12**, interval 2025-12-27 … 2026-05-26, confidence 22%
  - CPV 45214200, 45262000 · (Y) searched by “Evijärvi”, “koulu”, “kirjasto”
  - Place: Evijärvi, Järviseutu sub-region, South Ostrobothnia (city, geocoded from “Evijärvi”, 63.3671, 23.4769)
- **Actual tender (Y):** — No match
  - Judge: None of the notices is from Evijärven kunta or concerns a school and library construction contract in Evijärvi; the only school-library notice is Helsinki's Malminkartano campus in a different city and buyer.

### h1: A data centre developer receives a building permit or signs a land allocation deal with a Finnish municipality

- **Hypothesis h1:** A data centre developer receives a building permit or signs a land allocation deal with a Finnish municipality
  - Chain: Data centre land allocation or building permit granted by municipality → Developer requests municipal water, sewer and grid connections → Municipality or water utility tenders trunk sewer and water main extension (45232000) → Grid operator tenders substation and cable works (45231000) → Contractors bid on earthworks and site preparation for the campus
- **Signal (X)** (x = 2025-12-19): [Loviisa leases land to Nova Complex for data centre](https://www.loviisa.fi/ajankohtaista/kaupunki-vuokraa-tontin-nova-complex-oylle-datakeskusta-varten/) · Loviisan kaupunki / Nova Complex Oy, Loviisa
  > Loviisan kaupunki vuokraa noin 6 hehtaarin maa-alueen Nova Complex Oy:lle datakeskuksen rakentamista varten.
  - Researcher: confidence 75%. Two concrete, dated Finnish municipal land deals with data centre developers fit the chain: Seinäjoki signed a land sale to Pure DC in April 2026, and Loviisa signed a land lease with Nova Complex in December 2025 with a pre-construction agreement. Neither shows a published infrastructure tender yet, and I did not check the municipal procurement sites.
- **Forecast (Y′)** (frozen 2026-11-29 06:34:06 UTC): Loviisan kaupunki will tender “Trunk sewer and water main extension serving the Nova Complex data centre site in Loviisa”
  - Y′ = 2025-12-19 + 210 d (expert median) = **2026-07-17**, interval 2026-04-18 … 2026-10-15, confidence 16%
  - CPV 45232000, 45231000 · (Y) searched by “Loviisa”, “Nova Complex”, “datakeskus”
  - Place: Loviisa, Loviisa sub-region, Uusimaa (city, geocoded from “Loviisa”, 60.4570, 26.2256)
- **Actual tender (Y):** — No match
  - Judge: None of the notices is a trunk sewer or water main construction tender for the Nova Complex data centre; the closest, the Loviisa aggregates framework (ted:685786-2026), is a materials supply contract for 2027-2031, not this project.

- **Hypothesis h1:** A data centre developer receives a building permit or signs a land allocation deal with a Finnish municipality
  - Chain: Data centre land allocation or building permit granted by municipality → Developer requests municipal water, sewer and grid connections → Municipality or water utility tenders trunk sewer and water main extension (45232000) → Grid operator tenders substation and cable works (45231000) → Contractors bid on earthworks and site preparation for the campus
- **Signal (X)** (x = 2026-04-10): [Seinäjoki sells 22.3 ha data centre plot to Pure DC](https://www.seinajoki.fi/seinajoki-teki-historiansa-suurimman-tonttikaupan-datakeskusalueen-tontti-on-myyty-lahes-39-miljoonalla/) · Seinäjoen kaupunki / Pure DC (FIN01) PROJECTS Oy, Seinäjoki
  > Seinäjoen kaupunki on myynyt perjantaina 10.4. allekirjoitetulla kauppakirjalla Pure DC (FIN01) PROJECTS Oy:lle 22,3 hehtaarin tontin 3 868 592 eurolla.
  - Researcher: confidence 75%. Two concrete, dated Finnish municipal land deals with data centre developers fit the chain: Seinäjoki signed a land sale to Pure DC in April 2026, and Loviisa signed a land lease with Nova Complex in December 2025 with a pre-construction agreement. Neither shows a published infrastructure tender yet, and I did not check the municipal procurement sites.
- **Forecast (Y′)** (frozen 2026-11-29 06:34:05 UTC): Seinäjoen kaupunki will tender “Trunk sewer and water main extension and site preparation for the Pure DC data centre plot in Seinäjoki”
  - Y′ = 2026-04-10 + 240 d (expert median) − 30 d (Land sale signed and purchase price paid (EUR 3.87 million for 22.3 ha)) + 0 d (No stated construction start date or financing confirmed in signal) = **2026-11-06**, interval 2026-08-08 … 2027-02-04, confidence 18%
  - CPV 45232000, 45231000 · (Y) searched by “Seinäjoki”, “datakeskus”, “Pure DC”
  - Place: Seinäjoki, Seinäjoki sub-region, South Ostrobothnia (city, geocoded from “Seinäjoki”, 62.7907, 22.8397)
- **Actual tender (Y):** — No match
  - Judge: None of the notices covers the trunk sewer, water main or site preparation for the Pure DC data centre plot; the Seinäjoen kaupunki notices concern cleaning products, school furniture and a PIN for furniture, and the others are from different buyers on unrelated subjects.

- **Hypothesis h1:** A data centre developer receives a building permit or signs a land allocation deal with a Finnish municipality
  - Chain: Data centre land allocation or building permit granted by municipality → Developer requests municipal water, sewer and grid connections → Municipality or water utility tenders trunk sewer and water main extension (45232000) → Grid operator tenders substation and cable works (45231000) → Contractors bid on earthworks and site preparation for the campus
- **Signal (X)** (x = 2026-04-22): [Helsinki plans new data centre in Heikinlaakso, development reservation applied](https://www.hel.fi/fi/uutiset/lahdenvaylan-varteen-suunnitellaan-uutta-datakeskusta) · Helsingin kaupunki, Helsinki
  > Suurmetsän Heikinlaaksoon on haettu kehittämisvarausta datakeskushankkeelle.
  - Researcher: confidence 75%. Two concrete, dated Finnish municipal land deals with data centre developers fit the chain: Seinäjoki signed a land sale to Pure DC in April 2026, and Loviisa signed a land lease with Nova Complex in December 2025 with a pre-construction agreement. Neither shows a published infrastructure tender yet, and I did not check the municipal procurement sites.
- **Forecast (Y′)** (frozen 2026-11-29 06:34:08 UTC): Helsingin kaupunki (Helsingin Vesi for water and sewer works) will tender “Trunk sewer and water main extension and site preparation to serve a data centre campus in Heikinlaakso, Helsinki”
  - Y′ = 2026-04-22 + 210 d (expert median) = **2026-11-18**, interval 2026-08-20 … 2027-02-16, confidence 11%
  - CPV 45232000, 45111000 · (Y) searched by “Heikinlaakso”, “Suurmetsä”
  - Place: Helsinki, Helsinki sub-region, Uusimaa (city, geocoded from “Helsinki”, 60.1666, 24.9435)
- **Actual tender (Y):** — No match
  - Judge: None of the notices covers a trunk sewer or water main extension or data centre site preparation in Heikinlaakso; the Kymp notices are for maintenance, marine services, artificial turf, a senior centre, and a metro station.

### h2: The Finnish Defence Forces or Senate Properties approve new military construction programmes

- **Hypothesis h2:** The Finnish Defence Forces or Senate Properties approve new military construction programmes
  - Chain: Parliament or Ministry of Defence approves multi-year infrastructure budget → Defence Forces or Senaatti commissions feasibility and design of barracks, hangars or training areas → Design consultants and site surveys are procured → Construction tenders for barracks, hangars and firing ranges are issued → Specialist trades tender for fortification and security systems
- **Signal (X)** (x = 2026-04-02): [Sodankylä giant barracks to be built this summer; follow-on renovations of two 1980s barracks planned](https://yle.fi/a/74-20218630) · Puolustuskiinteistöt (Senaatti) / Ministry of Defence, Sodankylä, Lapland
  > Uuden kasarmin rakentaminen alkaa jo tänä kesänä. Investoinnista päätti puolustusministeri Antti Häkkänen tammikuussa.
  - Researcher: confidence 55%. A concrete, dated Finnish approval exists: the defence minister decided in January 2026 on a giant barracks at Sodankylä, and Puolustuskiinteistöt named a follow-on renovation of two 1980s barracks there. However, the Sodankylä new-build is already moving to construction in summer 2026, so its tender likely predates this window. The follow-on renovation is the better fit for the chain but is only announced, not yet tendered. I did not find a new base, air base or eastern border garrison decision in the window.
- **Forecast (Y′)** (frozen 2026-11-29 06:34:07 UTC): Senaatti (Puolustuskiinteistöt) / Ministry of Defence will tender “Renovation works for two 1980s barracks in Sodankylä, Lapland, following the new giant barracks investment”
  - Y′ = 2026-04-02 + 150 d (expert median) − 30 d (Investment decided by defence minister in January 2026) + 0 d (New barracks construction already starting summer 2026, so renovation tender may be bundled or follow design work) + 60 d (Renovation only announced, not yet designed or financed in detail) = **2026-09-29**, interval 2026-07-16 … 2026-12-13, confidence 19%
  - CPV 45210000, 45262000 · (Y) searched by “Sodankylä”, “kasarmi”
  - Place: Sodankylä, Northern Lapland, Lapland (city, geocoded from “Sodankylä”, 67.4190, 26.5902)
- **Actual tender (Y):** — No match
  - Judge: None of the notices is from Senaatti or the Ministry of Defence about renovating Sodankylä barracks; the only Senaatti notice is an asphalting framework PIN, and the rest are from other buyers on unrelated subjects.

### h8: A municipality or water utility decides on wastewater or drinking water plant upgrades to meet new PFAS or EU directive limits

- **Hypothesis h8:** A municipality or water utility decides on wastewater or drinking water plant upgrades to meet new PFAS or EU directive limits
  - Chain: Regulator or ELY-keskus orders or approves improvement program → Water utility commissions feasibility and design → Plant upgrade is approved in utility budget → Construction tenders for treatment process and building works are issued → Process equipment installation is tendered
- **Signal (X)** (x = 2026-03-25): [Mellanaava wastewater plant permit requires nitrogen removal; renovation planned](https://www.inergia.fi/vesihuoltoyhtio-valmistautuu-tuleviin-investointeihin/) · Inarin Lapin Vesi Oy, Inari, Lapland
  > Saimme joulukuussa pitkään odotetun ympäristölupapäätöksen Mellanaavan jätevedenpuhdistamolle. Päätöksessä edellytetään typenpoiston lisäämistä puhdistamon prosessiin.
  - Researcher: confidence 70%. One concrete, dated case fits the chain. Inari's Lapin Vesi Oy reports a December 2025 environmental permit decision for the Mellanaava wastewater plant requiring nitrogen removal within three years, with an estimated 6–10 MEUR renovation. The utility says it is starting baseline work and will tender the implementation afterwards, so the tender is still ahead. I found no Finnish PFAS-specific plant decision in this search, and only one source was read in full.
- **Forecast (Y′)** (frozen 2026-11-29 06:34:07 UTC): Inarin Lapin Vesi Oy will tender “Mellanaava wastewater treatment plant renovation with nitrogen removal process upgrade”
  - Y′ = 2026-03-25 + 90 d (expert median) − 30 d (Environmental permit granted in December 2025 requiring nitrogen removal) + 45 d (Utility states baseline work starts first, tender follows afterwards (no financing or start date confirmed)) = **2026-07-08**, interval 2026-05-24 … 2026-08-22, confidence 22%
  - CPV 45252000, 45232000 · (Y) searched by “Mellanaava”, “Inari”, “jätevedenpuhdistamo”
  - Place: Inari, Northern Lapland, Lapland (city, geocoded from “Inari”, 69.0635, 27.3187)
- **Actual tender (Y):** — No match
  - Judge: None of the three notices come from Inarin Lapin Vesi Oy or concern the Mellanaava wastewater treatment plant renovation, so there is no matching predicted tender.

### h6: A wellbeing services county approves investment in a new health centre or hospital wing

- **Hypothesis h6:** A wellbeing services county approves investment in a new health centre or hospital wing
  - Chain: Wellbeing services county board approves investment plan → Site selection and land purchase for health centre → Architectural design and building permit → Construction tenders for building and medical gas or ventilation systems
- **Signal (X)** (x = 2026-02-12): [Jämsä new social and health centre (sotekeskus) with loan authority](https://yle.fi/a/74-20209876) · Keski-Suomen hyvinvointialue (Keski-Suomi wellbeing services county), Jämsä, Keski-Suomi
  > Yli 34 miljoonaa euroa maksava rakennus on hyvinvointialueen suurin yksittäinen investointi, ja se rahoitetaan kokonaan lainarahalla.
  - Researcher: confidence 70%. Found one concrete, dated Finnish case: Keski-Suomen hyvinvointialue approved an investment plan for 2026–2029 in December 2025, and in February 2026 Yle reported a named new social and health centre in Jämsä (over €34M, loan-funded, on a named site, the former Seppola school plot leased from the city). It is not yet a tender, but the plan still needed ministry approval and the design was still at the zoning-change stage. I did not check for construction tenders.
- **Forecast (Y′)** (frozen 2026-11-29 06:34:09 UTC): Keski-Suomen hyvinvointialue (Keski-Suomi wellbeing services county) will tender “Construction of the new social and health centre (sotekeskus) in Jämsä, including building works and medical ventilation and gas systems”
  - Y′ = 2026-02-12 + 150 d (expert median) − 30 d (Loan funding authorised for the full project (over €34M, wholly loan-financed)) + 75 d (Design still at zoning-change stage and ministry approval still pending) + 60 d (Site is a leased former school plot from the city, not yet owned land) = **2026-09-25**, interval 2026-07-12 … 2026-12-09, confidence 22%
  - CPV 45215100, 45215110 · (Y) searched by “Jämsä”, “sotekeskus”, “Seppola”
  - Place: Jämsä, Jämsä sub-region, Central Finland (city, geocoded from “Jämsä”, 61.8638, 25.1897)
- **Actual tender (Y):** 🟡 Early: [ted:340804-2026](https://ted.europa.eu/en/notice/-/detail/340804-2026) (call for competition), 2026-05-19, Keski-Suomen hyvinvointialue/Tilapalvelut: “Finland – Construction work – Jämsän sosiaali- ja terveyskeskus, KVR-urakka”
  - Error (Y) − (Y′) = -129 days · lead from (X): 96 days
  - Judge: The earliest notice from the same buyer (Keski-Suomen hyvinvointialue/Tilapalvelut) for the Jämsä social and health centre construction project is ted:340804-2026, published 2026-05-19, and the later ted:384395-2026 repeats the same project.

### h10: State or municipal approval of a new rail or tramway project for a metropolitan area

- **Hypothesis h10:** State or municipal approval of a new rail or tramway project for a metropolitan area
  - Chain: Government budget or transport plan includes rail project → Transport Agency commissions design and environmental impact assessment → Land and permit decisions are taken → Tenders for civil engineering, track and station works are issued
- **Signal (X)** (x = 2025-11-17): [Vantaa city council approves revised tram project plan](https://www.vantaa.fi/fi/ajankohtaista/tiedote/kaupunginvaltuusto-hyvaksyi-vantaan-ratikan-tarkistetun-hankesuunnitelman) · Vantaan kaupunginvaltuusto (Vantaa city council), Vantaa, Helsinki metropolitan area
  > Vantaan kaupunginvaltuusto hyväksyi kokouksessaan 17. marraskuuta Vantaan ratikan tarkistetun hankesuunnitelman.
  - Researcher: confidence 50%. Several dated, named approvals of metro-area rail in the window, but the Vantaa tram is already in construction through its alliance, so its tender stage has likely passed. The Turku tram decision is still pending and conditional on state aid, and the Liminka–Oulu line is a national budget item outside a metro area.
- **Forecast (Y′)** (frozen 2026-11-29 06:34:15 UTC): Vantaan kaupunki (Vantaa city, tram project owner) will tender “Civil engineering, track and stop works for the Vantaa tram line, if a separate works tender is issued after the revised project plan”
  - Y′ = 2025-11-17 + 150 d (expert median) + 75 d (Tram already in construction through an alliance model, so a separate works tender may not follow) = **2026-06-30**, interval 2026-04-16 … 2026-09-13, confidence 3%
  - CPV 45234000, 45234115 · (Y) searched by “Vantaan ratikka”, “ratikka”
  - Place: Vantaa, Helsinki sub-region, Uusimaa (city, geocoded from “Vantaa”, 60.2930, 25.0437)
- **Actual tender (Y):** — No match
  - Judge: None of the notices concern civil engineering, track or stop works for the Vantaa tram line; they are telecom, electricity distribution, and fire-extinguisher procurements from different units or subjects.

- **Hypothesis h10:** State or municipal approval of a new rail or tramway project for a metropolitan area
  - Chain: Government budget or transport plan includes rail project → Transport Agency commissions design and environmental impact assessment → Land and permit decisions are taken → Tenders for civil engineering, track and station works are issued
- **Signal (X)** (x = 2026-04-27): [Turku tram decision goes to city council on 18 May](https://www.turku.fi/ajankohtaista/raitiotiepaatos-etenee-kaupunginvaltuuston-kasittelyyn-18-toukokuuta) · Turku city (Turun kaupunki), Turku
  > Kaupunginvaltuusto päättää viimeistään 15.6., rakennetaanko Turkuun raitiotie vai ei.
  - Researcher: confidence 50%. Several dated, named approvals of metro-area rail in the window, but the Vantaa tram is already in construction through its alliance, so its tender stage has likely passed. The Turku tram decision is still pending and conditional on state aid, and the Liminka–Oulu line is a national budget item outside a metro area.
- **Forecast (Y′)** (frozen 2026-11-29 06:34:10 UTC): Turun kaupunki (City of Turku) will tender “Civil engineering, track and stop construction works for a Turku tram (raitiotie) line, if the city council approves the project”
  - Y′ = 2026-04-27 + 150 d (expert median) + 60 d (Council decision still pending and conditional on state aid, so project not yet funded) = **2026-11-23**, interval 2026-09-09 … 2027-02-06, confidence 9%
  - CPV 45234115, 45231000 · (Y) searched by “Turku”, “raitiotie”
  - Place: Turku, Turku sub-region, Southwest Finland (city, geocoded from “Turku”, 60.4516, 22.2670)
- **Actual tender (Y):** — No match
  - Judge: No notice is a new tender for Turku tram civil engineering, track and stop works: the Turun Raitiotie Oy item is an amendment to an existing alliance contract, the PIN covers tram vehicles, and the Väylävirasto port-railway relocation is a separate project.

- **Hypothesis h10:** State or municipal approval of a new rail or tramway project for a metropolitan area
  - Chain: Government budget or transport plan includes rail project → Transport Agency commissions design and environmental impact assessment → Land and permit decisions are taken → Tenders for civil engineering, track and station works are issued
- **Signal (X)** (x = 2025-11-20): [Government budget proposal adds funding for Liminka–Oulu double track](https://lvm.fi/en/-/government-proposes-additions-to-2026-budget-new-transport-infrastructure-projects-and-rail-connections) · Liikenne- ja viestintäministeriö (Ministry of Transport and Communications), Oulu region, Finland
  > A budget authority of EUR 199 million and an appropriation of EUR 10 million are proposed for the Liminka–Oulu double track for 2026.
  - Researcher: confidence 50%. Several dated, named approvals of metro-area rail in the window, but the Vantaa tram is already in construction through its alliance, so its tender stage has likely passed. The Turku tram decision is still pending and conditional on state aid, and the Liminka–Oulu line is a national budget item outside a metro area.
- **Forecast (Y′)** (frozen 2026-11-29 06:34:13 UTC): Väylävirasto (Finnish Transport Infrastructure Agency) will tender “Construction works for the Liminka–Oulu railway double track”
  - Y′ = 2025-11-20 + 150 d (expert median) = **2026-04-19**, interval 2026-02-03 … 2026-07-03, confidence 12%
  - CPV 45234115, 45234000 · (Y) searched by “Liminka”, “Oulu”, “kaksoisraide”
  - Place: Oulu, Oulu sub-region, North Ostrobothnia (city, geocoded from “Oulu region”, 65.0118, 25.4702)
- **Actual tender (Y):** ✅ Hit: [ted:383178-2026](https://ted.europa.eu/en/notice/-/detail/383178-2026) (prior information notice), 2026-06-04, Väylävirasto: “Finland – Railway construction works – Kutsu markkinavuoropuheluun, Ratahanke Liminka-Oulu kaksoisraide”
  - Error (Y) − (Y′) = +46 days · lead from (X): 196 days
  - Judge: This PIN from Väylävirasto announces market dialogue on the future design and construction contracts for the Liminka–Oulu double track, and it is the earliest notice for that project (dated 2026-06-04, before the 2026-09-08 call).

## Other hypotheses

| | Hypothesis | Prior | Research |
|---|---|---|---|
| h3 | The government or Finnish Transport Infrastructure Agency decides to fund a new border security barrier or border road project | 70% | not researched |
| h4 | A battery, hydrogen or chemical plant investment receives a final investment decision in Finland | 75% | dropped at 20%: Two searches and no page reads turned up no concrete battery, hydrogen or chemical plant final investment decision in Finland dated 2025-11 to 2026-04, with a municipal zoning or infrastructure link. The closest hit is a 95 MW battery storage project sold to a fund, which is an acquisition rather than a plant FID, and the Säkylä biogas FID was postponed, so it does not fit. |
| h7 | A municipality adopts a land allocation decision for residential development, opening housing construction | 85% | dropped at 30%: Searches found only small-scale or plot-level items in the six named cities, not a large new residential area with a stated start date for street and utility works. The one concrete Helsinki item is a tonttipäällikkö decision revising reservation terms for a few plots in Kaarela and Malmi, and it covers no new district or infrastructure timetable, so the chain fit is weak. |
| h9 | Heavy rainfall or flood damage triggers emergency and permanent repair of stormwater and road infrastructure | 70% | not researched |
| h11 | Government or municipality approves a large energy renovation subsidy programme for public buildings | 70% | not researched |
| h12 | A nuclear plant decision triggers outage, life-extension or new-build preparation works | 65% | not researched |
| h13 | A port expansion or offshore wind project receives a permit and investment decision | 70% | not researched |
| h14 | A utility or grid operator decides on transmission line or substation expansion linked to new industrial load | 75% | not researched |
| h15 | A university or research institute approves a new campus or laboratory building | 60% | not researched |
| h16 | A state-owned or municipal property company approves renovation of a large public office or residential building | 70% | not researched |
| h17 | A municipality or the state approves a new bridge or tunnel project to relieve a traffic bottleneck | 75% | not researched |
| h18 | A government decision triggers housing or care home construction for older people | 70% | not researched |
| h19 | A municipality approves a new cemetery, sports arena or cultural centre investment | 70% | not researched |
| h20 | A public sector or private developer announces mass timber or modular construction programme | 60% | not researched |
