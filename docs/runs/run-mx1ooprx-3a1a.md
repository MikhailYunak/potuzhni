# POTUZHNI run run-mx1ooprx-3a1a

| Sphere | Domain | Countries | As-of date (C) | Started | Cost |
|---|---|---|---|---|---|
| CPV 45 · Construction work | — | Europe | 2026-05-01 | 2026-11-29 10:15 UTC | $0.0393 |

**Pipeline:** 20 hypotheses → 8 researched → 8 kept → 15 signals (X) → 15 forecasts (Y′, frozen) → 0 hit · 0 early · 1 late · 13 no match · 1 due before C · 0 not due yet · 0 without a tender source.

Rules: signals (X) are published before the as-of date (C) (checked by code against the source); forecasts are saved before any tender after (C) is read; the actual tender (Y) is the first public notice of the matching project (TED or the dataset) after (C).

## Proven cases (1)

### Abwasserzweckverband Donnsberggruppe (Gemeinde Nordendorf): Sanierung und Ertüchtigung der Kläranlage Allmannshofen (wastewater treatment plant renovation and upgrade)

- **Hypothesis h5:** A water regulator or national authority sets stricter wastewater or drinking water standards with a compliance deadline
  - Chain: Regulator sets new limits, for example for PFAS, nutrients or microplastics → Utilities must submit compliance plans to the regulator → Board approves capital investment plan for treatment plants → Treatment plant upgrades tendered
- **Signal (X)** (x = 2025-12-01): [Sanierung und Ertüchtigung der Kläranlage Allmannshofen (Abwasserzweckverband Donnsberggruppe)](https://www.nordendorf.de/index.php/aktuelles/aktuelle-projekte/1072-erweiterung-und-ertuechtigung-der-klaeranlage-erste-informationen-zu-beitraegen-fuer-buergerinnen-und-buerger) · Abwasserzweckverband Donnsberggruppe (Gemeinde Nordendorf), Allmannshofen / Nordendorf, Bayern, DE
  > Ablauf der wasserrechtlichen Genehmigung Ende 2026 – für die Neuerteilung gelten strengere Grenzwerte, insbesondere für Ammonium (NH₄-N < 5 mg/l) und Phosphor (Pges < 1 mg/l).
  - Researcher: confidence 70%. One concrete, dated German case fits the chain: the Allmannshofen wastewater association plant (Nordendorf) faces stricter NH4-N and phosphorus limits when its permit is reissued at the end of 2026, and it has a €12.3m investment with a tender planned for May to July 2026, which has not yet started. The council decision on financing supports the investment-approval link. The Dutch search found nothing relevant, and the plan is for a single plant, so this is not yet several independent cases.
- **Forecast (Y′)** (frozen 2026-11-29 10:17:40 UTC): Abwasserzweckverband Donnsberggruppe (Gemeinde Nordendorf) will tender “Sanierung und Ertüchtigung der Kläranlage Allmannshofen (wastewater treatment plant renovation and upgrade)”
  - Y′ = 2025-12-01 + 151 d (date stated in the source) = **2026-05-01**, interval 2026-03-17 … 2026-06-15, confidence 42%
  - CPV 45252000, 45232400 · (Y) searched by “Allmannshofen”, “Kläranlage”, “Nordendorf”
  - Place: Allmannshofen, Nordendorf, Augsburg (district) (city, geocoded from “Allmannshofen, Bayern”, 48.6125, 10.8089)
- **Actual tender (Y):** 🟡 Late: [ted:418425-2026](https://ted.europa.eu/en/notice/-/detail/418425-2026) (call for competition), 2026-06-18, Abwasserzweckverband Donnsberggruppe: “Germany – Electrical installation work – Ertüchtigung / Erweiterung Kläranlage,Elektrotechnik”
  - Error (Y) − (Y′) = +48 days · lead from (X): 199 days
  - Judge: All three AZV Donnsberggruppe calls describe the same Ertüchtigung/Erweiterung of the existing treatment plant, so I chose the lowest-numbered (earliest) of them, ted:418425-2026, though the snippets don't name Allmannshofen explicitly.

## Kept hypotheses

### h1: A developer buys a zoned plot for residential construction after a local zoning plan is adopted

- **Hypothesis h1:** A developer buys a zoned plot for residential construction after a local zoning plan is adopted
  - Chain: Municipal council adopts zoning plan (Bebauungsplan) for a residential area → Developer acquires plots and commissions feasibility and architectural design → Building permit issued → Developer or municipality tenders site preparation, utilities and construction
- **Signal (X)** (x = 2026-01-16): [Bautzen council adopts residential zoning plan (vorhabenbezogener B-Plan 'Wohngebiet')](https://www.bautzen.de/fileadmin/media/amtsblatt/2026/Amtsblatt_2_2026.pdf) · Stadt Bautzen (Stadtrat), Bautzen, Saxony
  > Der Stadtrat der Stadt Bautzen hat am 29.10.2025 den vorhabenbezogenen Bebauungsplan "Wohngebiet – ... 1 Baugesetzbuch (BauGB) beschlossen.
  - Researcher: confidence 60%. I found concrete, dated council decisions in Germany that adopt residential zoning plans within the window: Bautzen (decision 29.10.2025, published 2026-01-16) and Eilenburg (decision 01.12.2025). Monheim's 'Wohnen am Wald' item is only a start-of-procedure decision, and the Eilenburg snippet does not explicitly say the plan is residential. I found no follow-on developer or municipal construction tender in these areas, and the Polish results were mostly undated, so I did not use them.
- **Forecast (Y′)** (frozen 2026-11-29 10:17:32 UTC): Stadt Bautzen will tender “Site clearance, earthworks, utility and road connections and residential construction for the Wohngebiet covered by the vorhabenbezogener B-Plan adopted in Bautzen”
  - Y′ = 2026-01-16 + 270 d (expert median) = **2026-10-13**, interval 2026-06-15 … 2027-02-10, confidence 13%
  - CPV 45111000, 45112000 · (Y) searched by “Bautzen”, “Wohngebiet”, “vorhabenbezogener Bebauungsplan”
  - Place: Bautzen, Bautzen - Budyšin, Saxony (city, geocoded from “Bautzen, Saxony”, 51.1809, 14.4276)
- **Actual tender (Y):** — No match
  - Judge: No notice is from Stadt Bautzen or its units for earthworks, utilities, or residential construction on the Bautzen B-Plan Wohngebiet; the Landratsamt Bautzen notices are school transport and the other buyers' projects are elsewhere.

- **Hypothesis h1:** A developer buys a zoned plot for residential construction after a local zoning plan is adopted
  - Chain: Municipal council adopts zoning plan (Bebauungsplan) for a residential area → Developer acquires plots and commissions feasibility and architectural design → Building permit issued → Developer or municipality tenders site preparation, utilities and construction
- **Signal (X)** (x = 2025-12-18): [Eilenburg council adopts B-Plan for 3.6 ha area in Eilenburg-Ost](https://www.eilenburg.de/downloads/datei/OTk1ZDAxODcyN2E2ZmI1ZGpSaGxwWDliTGtvS1p5aGh4WU9wazMrOTRpSFFLMWYwaHJFUW01L29VR1cvY1BPbVdzcGRWTmwrWUhGQVhKbGRVM2lCY1hKTllwM2U4a3hsT09OYTRRanp3NXNRL1hCakU0TUZzQlJ2VlFtaWFGeUdITXBHVTRwNE5kdlp6dnl2R0dJYWVoTDRwVmtIeHRNaEd1V2VIUnNkSTVWUnhreG4rQVVuR2gzOXBqND0) · Große Kreisstadt Eilenburg (Stadtrat), Eilenburg, Saxony
  > Der Stadtrat hat in seiner öffentlichen Sitzung am 01.12.2025 beschlossen, für ein ca. 3,6 ha großes. Gebiet in Eilenburg-Ost einen Bebauungsplan (B-Plan) ...
  - Researcher: confidence 60%. I found concrete, dated council decisions in Germany that adopt residential zoning plans within the window: Bautzen (decision 29.10.2025, published 2026-01-16) and Eilenburg (decision 01.12.2025). Monheim's 'Wohnen am Wald' item is only a start-of-procedure decision, and the Eilenburg snippet does not explicitly say the plan is residential. I found no follow-on developer or municipal construction tender in these areas, and the Polish results were mostly undated, so I did not use them.
- **Forecast (Y′)** (frozen 2026-11-29 10:17:33 UTC): Große Kreisstadt Eilenburg will tender “Site preparation, earthworks, road and utility connections for residential development in Eilenburg-Ost B-Plan area (3.6 ha)”
  - Y′ = 2025-12-18 + 270 d (expert median) = **2026-09-14**, interval 2026-05-17 … 2027-01-12, confidence 11%
  - CPV 45112000, 45232000 · (Y) searched by “Eilenburg-Ost”, “Bebauungsplan”
  - Place: Eilenburg Ost, 26, Ostbahnhofstraße (address, geocoded from “Eilenburg-Ost, Eilenburg, Saxony”, 51.4632, 12.6669)
- **Actual tender (Y):** — No match
  - Judge: None of the notices is published by Große Kreisstadt Eilenburg, and the closest site-preparation notice (Gemeinde Grünheide) is a different buyer and a land sale, not the Eilenburg-Ost earthworks and utilities tender.

- **Hypothesis h1:** A developer buys a zoned plot for residential construction after a local zoning plan is adopted
  - Chain: Municipal council adopts zoning plan (Bebauungsplan) for a residential area → Developer acquires plots and commissions feasibility and architectural design → Building permit issued → Developer or municipality tenders site preparation, utilities and construction
- **Signal (X)** (x = 2025-11-27): [Monheim council starts procedure for 'Wohnen am Wald' residential B-Plan 179M](https://stadtrat.monheim.de/bi/download/00189314.pdf) · Stadt Monheim am Rhein (Stadtrat), Monheim am Rhein, North Rhine-Westphalia
  > Die Aufstellung des vorhabenbezogenen Bebauungsplans 179M „Wohnen am. Wald“ wird gemäß § 2 Abs. 1 in Verbindung mit § 12 Baugesetzbuch (BauGB) beschlossen.
  - Researcher: confidence 60%. I found concrete, dated council decisions in Germany that adopt residential zoning plans within the window: Bautzen (decision 29.10.2025, published 2026-01-16) and Eilenburg (decision 01.12.2025). Monheim's 'Wohnen am Wald' item is only a start-of-procedure decision, and the Eilenburg snippet does not explicitly say the plan is residential. I found no follow-on developer or municipal construction tender in these areas, and the Polish results were mostly undated, so I did not use them.
- **Forecast (Y′)** (frozen 2026-11-29 10:17:33 UTC): Stadt Monheim am Rhein will tender “Site clearance, earthworks, utility and road connections and residential building construction for the 'Wohnen am Wald' area (B-Plan 179M)”
  - Y′ = 2025-11-27 + 270 d (expert median) = **2026-08-24**, interval 2026-04-26 … 2026-12-22, confidence 13%
  - CPV 45112000, 45232000 · (Y) searched by “Wohnen am Wald”, “179M”, “Monheim”
  - Place: Monheim am Rhein, Kreis Mettmann, North Rhine-Westphalia (city, geocoded from “Monheim am Rhein, North Rhine-Westphalia”, 51.0909, 6.8812)
- **Actual tender (Y):** — No match
  - Judge: None of the notices concerns the 'Wohnen am Wald' B-Plan 179M project; the closest, Monheimer Wohnen GmbH's 'Im Rosengarten' multi-dwelling tender, is a different site and buyer-unit scope, and the rest are unrelated works or buyers.

### h2: A national government approves a school construction or modernisation programme with ring-fenced funds

- **Hypothesis h2:** A national government approves a school construction or modernisation programme with ring-fenced funds
  - Chain: Government approves a national school infrastructure programme and allocates funds → Regional authorities select projects and approve budgets → Municipalities commission design and feasibility studies → Construction tenders for new or renovated school buildings
- **Signal (X)** (x = 2026-03-23): [Dote Scuola 2026/27 e interventi edilizia scolastica (Lombardia)](https://anci.lombardia.it/dettaglio-circolari/2026323142-dote-scuola-2026-27-e-interventi-edilizia-scolastica/anci.lombardia.it) · ANCI Lombardia, Lombardia
  > I Comuni e le Città metropolitane potranno presentare la richiesta entro le ore 15.00 di lunedì 30 marzo 2026 mediante il sistema informativo disponibile al
  - Researcher: confidence 60%. Italy shows concrete 2026 activity: a national school-building decree (206.8 million euros, Ministry of Education, date not visible) and a Lombardy regional call where municipalities applied for school-building funds by 30 March 2026. Both fit the funding-to-municipal-project chain, but the Lombardy call is a 2026 application round, and I could not confirm project lists or whether tenders have already started.
- **Forecast (Y′)** (frozen 2026-11-29 10:17:33 UTC): Comune beneficiario del finanziamento regionale (Lombardia), in attesa di assegnazione Dote Scuola 2026/27 per interventi di edilizia scolastica will tender “Lavori di costruzione, ristrutturazione e riqualificazione di edifici scolastici e palestre in Lombardia”
  - Y′ = 2026-03-23 + 150 d (expert median) = **2026-08-20**, interval 2026-06-06 … 2026-11-03, confidence 19%
  - CPV 45214200, 45212000 · (Y) searched by “Dote Scuola”, “edilizia scolastica”, “Lombardia”
  - Place: Lombardy, Italy (region, geocoded from “Lombardia”, 45.5704, 9.7733)
- **Actual tender (Y):** — No match
  - Judge: The forecast names no specific comune, so no notice can be shown to come from the forecast buyer, and the Pioltello PIN is only a Lombardy school-works candidate without any link to the Dote Scuola funding.

- **Hypothesis h2:** A national government approves a school construction or modernisation programme with ring-fenced funds
  - Chain: Government approves a national school infrastructure programme and allocates funds → Regional authorities select projects and approve budgets → Municipalities commission design and feasibility studies → Construction tenders for new or renovated school buildings
- **Signal (X)** (x = 2026-02-11): [Piccoli Comuni: decreto di assegnazione delle risorse del Piano nazionale](https://www.progettoomnia.it/hub/3454-omnia-del-sindaco/86422-piccoli-comuni-decreto-di-assegnazione-delle-risorse-del-piano-nazionale) · Ministero dell'Interno (decreto 24 dicembre 2025), Italia
  > Edilizia scolastica - Sistema integrato 0-6 anni: nuovo Piano 2026-2030 e risorse ai comuni.
  - Researcher: confidence 60%. Italy shows concrete 2026 activity: a national school-building decree (206.8 million euros, Ministry of Education, date not visible) and a Lombardy regional call where municipalities applied for school-building funds by 30 March 2026. Both fit the funding-to-municipal-project chain, but the Lombardy call is a 2026 application round, and I could not confirm project lists or whether tenders have already started.
- **Forecast (Y′)** (frozen 2026-11-29 10:17:35 UTC): Comune beneficiario del Piano nazionale per l'edilizia scolastica (Ministero dell'Interno, decreto 24 dicembre 2025) will tender “Lavori di costruzione o riqualificazione di edifici scolastici per il sistema integrato 0-6 anni finanziati dal Piano nazionale 2026-2030”
  - Y′ = 2026-02-11 + 150 d (expert median) − 30 d (Ring-fenced national funds assigned by ministerial decree (decreto 24 dicembre 2025)) + 30 d (Lombardy regional call with municipal applications due 30 March 2026, so project lists still pending) = **2026-07-11**, interval 2026-04-27 … 2026-09-24, confidence 19%
  - CPV 45214200, 45212000 · (Y) searched by “edilizia scolastica”, “0-6 anni”, “Piano nazionale”
  - Place: Italy (country, geocoded from “Italia”, 42.6384, 12.6743)
- **Actual tender (Y):** — No match
  - Judge: The only construction notices for early-childhood or school buildings are the Vastogirardi PNRR asilo nido tenders, which fund a different plan (PNRR Missione 4.1.1) rather than the 2026-2030 national plan, and the forecast does not identify its buyer as Vastogirardi.

### h3: Energy-efficiency renovation grants for public buildings are awarded to municipalities

- **Hypothesis h3:** Energy-efficiency renovation grants for public buildings are awarded to municipalities
  - Chain: Government or EU fund announces grant calls for public building energy renovation → Grant awards published to named municipalities → Municipalities hire energy consultants and prepare project documentation → Renovation works tendered: insulation, windows, heating
- **Signal (X)** (x = 2025-11-03): [Gmina Radków awarded ~14 mln PLN for public building thermomodernisation (FEDS 2021-2027)](https://efficon.pl/niemal-14-mln-dotacji-dla-gminy-radkow-termomodernizacje-budynkow-publicznych/) · Gmina Radków (lead), Gmina Nowa Ruda (partner); Fundusze Europejskie dla Dolnego Śląska, Dolnośląskie (Lower Silesia), Poland
  > Przyznana kwota dofinansowania: 13.987.328,09 zł.
  - Researcher: confidence 65%. One concrete, dated Polish award fits the chain: a named municipality (Gmina Radków) was granted about 14 mln PLN for thermal renovation of public buildings under FEDS 2021-2027, published 2025-11-03. I did not find a follow-up design or works tender, and the Czech search turned up only general household or housing subsidy programmes.
- **Forecast (Y′)** (frozen 2026-11-29 10:17:38 UTC): Gmina Radków will tender “Thermal modernisation works (insulation, windows and doors, heating) for public buildings in Gmina Radków, funded under FEDS 2021-2027”
  - Y′ = 2025-11-03 + 150 d (expert median) = **2026-04-02**, interval 2026-01-17 … 2026-06-16, confidence 20%
  - CPV 45321000, 45331000, 45453000 · (Y) searched by “Radków”, “termomodernizacja”
  - Place: Radków, gmina Radków, Kłodzko County (city, geocoded from “Radków, Dolnośląskie”, 50.5042, 16.4014)
- **Actual tender (Y):** — No match
  - Judge: No notice from Gmina Radków covers thermal modernisation of public buildings; its only notices are waste-collection tenders, and the thermal modernisation notices come from other buyers.

### h6: A rail infrastructure project receives final environmental or planning approval

- **Hypothesis h6:** A rail infrastructure project receives final environmental or planning approval
  - Chain: Rail project receives environmental impact approval and building permit → Infrastructure manager secures financing and approves detailed design → Early works tendered: earthworks, bridges, cable routing → Main track and signalling construction tendered
- **Signal (X)** (x = 2025-12-23): [Monopoli: definitive design approved for three level-crossing removals](https://www.rfi.it/it/news-e-media/comunicati-stampa-e-news/2025/12/23/rfi---puglia--approvato-il-progetto-definitivo-per-l-eliminazion.html) · Rete Ferroviaria Italiana (Gruppo FS), Monopoli (BA), Puglia
  > È stato approvato il progetto definitivo per eliminare tre passaggi a livello nel Comune di Monopoli.
  - Researcher: confidence 70%. Two concrete, dated planning approvals by named infrastructure managers fit the first step of the chain: RFI approved the definitive design for three level-crossing removals in Monopoli (Dec 2025), and PKP PLK obtained a location decision for line 12 Skierniewice–Łuków (issued Feb 2026, announced Mar 2026). Neither was checked for a pre-information notice or framework agreement, and the Monopoli approval is a design approval rather than a formal environmental decision.
- **Forecast (Y′)** (frozen 2026-11-29 10:17:38 UTC): Rete Ferroviaria Italiana (Gruppo FS) will tender “Construction works for the elimination of three level crossings in Monopoli (BA)”
  - Y′ = 2025-12-23 + 180 d (expert median) = **2026-06-21**, interval 2026-03-23 … 2026-09-19, confidence 15%
  - CPV 45234000, 45221000 · (Y) searched by “Monopoli”, “passaggi a livello”
  - Place: Monopoli, Bari, Apulia (city, geocoded from “Monopoli, Puglia”, 40.9522, 17.2999)
- **Actual tender (Y):** — No match
  - Judge: No notice covers the Monopoli level-crossing elimination works; the RFI notices are track milling and grinding framework agreements, and the other notices come from different buyers or subjects.

- **Hypothesis h6:** A rail infrastructure project receives final environmental or planning approval
  - Chain: Rail project receives environmental impact approval and building permit → Infrastructure manager secures financing and approves detailed design → Early works tendered: earthworks, bridges, cable routing → Main track and signalling construction tendered
- **Signal (X)** (x = 2026-03-17): [Location decision for rail line 12 modernisation (Skierniewice–Góra Kalwaria section)](https://tarczyn.pl/wiadomosci/134052/decyzja-wojewody-mazowieckiego-ws-linii-kolejowej-nr-12-w-gminie) · Wojewoda Mazowiecki / PKP Polskie Linie Kolejowe S.A., Gmina Tarczyn, Mazowieckie
  > Wojewoda Mazowiecki, na wniosek inwestora - PKP Polskie Linie Kolejowe S.A. - wydał decyzję o ustaleniu lokalizacji linii kolejowej dla inwestycji polegającej na budowie i przebudowie infrastruktury kolejowej
  - Researcher: confidence 70%. Two concrete, dated planning approvals by named infrastructure managers fit the first step of the chain: RFI approved the definitive design for three level-crossing removals in Monopoli (Dec 2025), and PKP PLK obtained a location decision for line 12 Skierniewice–Łuków (issued Feb 2026, announced Mar 2026). Neither was checked for a pre-information notice or framework agreement, and the Monopoli approval is a design approval rather than a formal environmental decision.
- **Forecast (Y′)** (frozen 2026-11-29 10:17:38 UTC): PKP Polskie Linie Kolejowe S.A. will tender “Modernisation and reconstruction works on rail line 12, Skierniewice–Góra Kalwaria section (track, bridges, earthworks and signalling)”
  - Y′ = 2026-03-17 + 90 d (expert median) = **2026-06-15**, interval 2026-05-01 … 2026-07-30, confidence 10%
  - CPV 45234115, 45234000 · (Y) searched by “Góra Kalwaria”, “Skierniewice”, “linia 12”
  - Place: Tarczyn, gmina Tarczyn, Piaseczno County (city, geocoded from “Tarczyn, Mazowieckie”, 51.9803, 20.8340)
- **Actual tender (Y):** — No match
  - Judge: None of the notices covers line 12 Skierniewice–Góra Kalwaria; they concern lines 622, 623/628, and 353 (Toruń) and are dated outside the forecast window, so no notice matches the predicted tender.

### h4: Storm, flood or landslide damage is declared a state of emergency

- **Hypothesis h4:** Storm, flood or landslide damage is declared a state of emergency
  - Chain: Extreme weather event damages roads, bridges and water infrastructure → Government or regional authority declares emergency and allocates reconstruction funds → Damage assessment completed by authorities → Emergency and reconstruction works tendered for roads, bridges, culverts and river banks
- **Signal (X)** (x = 2026-04-14): [Spain Council of Ministers notes emergency declaration for Guadiana storm damage to hydraulic infrastructure](https://www.lamoncloa.gob.es/consejodeministros/referencias/paginas/2026/20260414-referencia-rueda-de-prensa-ministros.aspx) · Consejo de Ministros (Gobierno de España), Andalucía and Extremadura
  > ACUERDO por el que se toma razón de la declaración de emergencia de las actuaciones para paliar los daños provocados por los fenómenos meteorológicos extremos de 2026 en infraestructuras hidráulicas de la demarcación hidrográfica del Guadiana en las Comunidades Autónomas de Andalucía y Extremadura, por un importe máximo de 7.000.000 de euros.
  - Researcher: confidence 75%. Several concrete, dated events in Spain and Italy fit the chain: Spain's Council of Ministers took note of emergency declarations for storm damage to hydraulic infrastructure, and Andalusia planned 45 emergency road works after the storm train. Italy's Bologna metropolitan city has a post-flood road programme with named provincial roads and bridges, with tenders still to come. None of these are confirmed as direct awards, and the Italian items concern 2023–2024 floods.
- **Forecast (Y′)** (frozen 2026-11-29 10:17:37 UTC): Confederación Hidrográfica del Guadiana (Ministerio para la Transición Ecológica y el Reto Demográfico) will tender “Emergency reconstruction works on hydraulic infrastructure (river banks, culverts, flood protection) in the Guadiana basin in Andalucía and Extremadura”
  - Y′ = 2026-04-14 + 90 d (expert median) − 45 d (Emergency declaration already taken note of by Council of Ministers, up to 7,000,000 euros) = **2026-05-29**, interval 2026-04-14 … 2026-07-13, confidence 18%
  - CPV 45246000, 45232000 · (Y) searched by “Guadiana”, “emergencia”, “hidráulicas”
  - Place: Spain (country, geocoded from “Spain”, 39.3261, -4.8380)
- **Actual tender (Y):** — No match
  - Judge: None of the Confederación Hidrográfica del Guadiana notices is a works contract for emergency reconstruction of hydraulic infrastructure; they cover trucks, EU-funded project follow-up, communication, and technical assistance, so none matches the forecast project.

- **Hypothesis h4:** Storm, flood or landslide damage is declared a state of emergency
  - Chain: Extreme weather event damages roads, bridges and water infrastructure → Government or regional authority declares emergency and allocates reconstruction funds → Damage assessment completed by authorities → Emergency and reconstruction works tendered for roads, bridges, culverts and river banks
- **Signal (X)** (x = 2026-03-11): [Junta de Andalucía plans 45 emergency works on regional road network after storm train](https://www.juntadeandalucia.es/sites/default/files/2026-03/CG11032026.pdf) · Junta de Andalucía - Consejo de Gobierno, Andalucía
  > 45 obras de emergencia previstas. Junta de Andalucía para reparar los daños ocasionados por el tren de borrascas en la red de carreteras de titularidad autonó
  - Researcher: confidence 75%. Several concrete, dated events in Spain and Italy fit the chain: Spain's Council of Ministers took note of emergency declarations for storm damage to hydraulic infrastructure, and Andalusia planned 45 emergency road works after the storm train. Italy's Bologna metropolitan city has a post-flood road programme with named provincial roads and bridges, with tenders still to come. None of these are confirmed as direct awards, and the Italian items concern 2023–2024 floods.
- **Forecast (Y′)** (frozen 2026-11-29 10:17:40 UTC): Junta de Andalucía - Consejo de Gobierno will tender “Emergency repair works on regional road network damaged by storm train (45 works)”
  - Y′ = 2026-03-11 + 180 d (expert median) − 60 d (Emergency declared and 45 works already planned by the Junta) = **2026-07-09**, interval 2026-04-10 … 2026-10-07, confidence 31%
  - CPV 45233000, 45221000 · (Y) searched by “Andalucía”, “emergencia”, “borrascas”
  - Place: Seville, Sevilla, Andalusia (city, geocoded from “Sevilla, Andalucía”, 37.3886, -5.9953)
- **Actual tender (Y):** — No match
  - Judge: No notice is an emergency repair tender for storm-damaged regional roads by Junta de Andalucía Consejo de Gobierno; the Junta notices are for habitat mapping, school transport, sign language, juvenile services, and none concern road works.

- **Hypothesis h4:** Storm, flood or landslide damage is declared a state of emergency
  - Chain: Extreme weather event damages roads, bridges and water infrastructure → Government or regional authority declares emergency and allocates reconstruction funds → Damage assessment completed by authorities → Emergency and reconstruction works tendered for roads, bridges, culverts and river banks
- **Signal (X)** (x = 2025-11-14): [Bologna metropolitan city: flood-damaged provincial roads SP 325, SP 79, SP 61, SP 38 funded by commissioner ordinances](https://www.renonews.it/primo-piano/2025/11/14/alluvione-il-punto-sugli-interventi-di-ripristino-delle-strade-provinciali/) · Città metropolitana di Bologna / Commissario Straordinario alla ricostruzione, Monzuno, Marzabotto, San Benedetto Val di Sambro (Emilia-Romagna)
  > Progetti e lavori nell'ambito della convenzione con CONSAP (Concessionaria Servizi Assicurativi Pubblici Spa).
  - Researcher: confidence 75%. Several concrete, dated events in Spain and Italy fit the chain: Spain's Council of Ministers took note of emergency declarations for storm damage to hydraulic infrastructure, and Andalusia planned 45 emergency road works after the storm train. Italy's Bologna metropolitan city has a post-flood road programme with named provincial roads and bridges, with tenders still to come. None of these are confirmed as direct awards, and the Italian items concern 2023–2024 floods.
- **Forecast (Y′)** (frozen 2026-11-29 10:17:40 UTC): Città metropolitana di Bologna will tender “Reconstruction works on flood-damaged provincial roads SP 325, SP 79, SP 61 and SP 38 in Monzuno, Marzabotto and San Benedetto Val di Sambro”
  - Y′ = 2025-11-14 + 150 d (expert median) − 60 d (Works funded by commissioner ordinances and a CONSAP convention (funding confirmed)) = **2026-02-12**, interval 2025-11-29 … 2026-04-28, confidence 21%
  - CPV 45233000, 45221000 · (Y) searched by “Monzuno”, “Marzabotto”, “SP 325”
  - Place: Bologna, Emilia-Romagna, Italy (city, geocoded from “Bologna, Emilia-Romagna”, 44.4938, 11.3426)
- **Actual tender (Y):** — Due before C
  - Judge: The forecast interval ended on 2026-04-28, before C (2026-05-01): the tender would already have been public at C, so it is not a forecast.

### h5: A water regulator or national authority sets stricter wastewater or drinking water standards with a compliance deadline

- **Hypothesis h5:** A water regulator or national authority sets stricter wastewater or drinking water standards with a compliance deadline
  - Chain: Regulator sets new limits, for example for PFAS, nutrients or microplastics → Utilities must submit compliance plans to the regulator → Board approves capital investment plan for treatment plants → Treatment plant upgrades tendered
- **Signal (X)** (x = 2025-12-01): [Sanierung und Ertüchtigung der Kläranlage Allmannshofen (Abwasserzweckverband Donnsberggruppe)](https://www.nordendorf.de/index.php/aktuelles/aktuelle-projekte/1072-erweiterung-und-ertuechtigung-der-klaeranlage-erste-informationen-zu-beitraegen-fuer-buergerinnen-und-buerger) · Abwasserzweckverband Donnsberggruppe (Gemeinde Nordendorf), Allmannshofen / Nordendorf, Bayern, DE
  > Ablauf der wasserrechtlichen Genehmigung Ende 2026 – für die Neuerteilung gelten strengere Grenzwerte, insbesondere für Ammonium (NH₄-N < 5 mg/l) und Phosphor (Pges < 1 mg/l).
  - Researcher: confidence 70%. One concrete, dated German case fits the chain: the Allmannshofen wastewater association plant (Nordendorf) faces stricter NH4-N and phosphorus limits when its permit is reissued at the end of 2026, and it has a €12.3m investment with a tender planned for May to July 2026, which has not yet started. The council decision on financing supports the investment-approval link. The Dutch search found nothing relevant, and the plan is for a single plant, so this is not yet several independent cases.
- **Forecast (Y′)** (frozen 2026-11-29 10:17:40 UTC): Abwasserzweckverband Donnsberggruppe (Gemeinde Nordendorf) will tender “Sanierung und Ertüchtigung der Kläranlage Allmannshofen (wastewater treatment plant renovation and upgrade)”
  - Y′ = 2025-12-01 + 151 d (date stated in the source) = **2026-05-01**, interval 2026-03-17 … 2026-06-15, confidence 42%
  - CPV 45252000, 45232400 · (Y) searched by “Allmannshofen”, “Kläranlage”, “Nordendorf”
  - Place: Allmannshofen, Nordendorf, Augsburg (district) (city, geocoded from “Allmannshofen, Bayern”, 48.6125, 10.8089)
- **Actual tender (Y):** 🟡 Late: [ted:418425-2026](https://ted.europa.eu/en/notice/-/detail/418425-2026) (call for competition), 2026-06-18, Abwasserzweckverband Donnsberggruppe: “Germany – Electrical installation work – Ertüchtigung / Erweiterung Kläranlage,Elektrotechnik”
  - Error (Y) − (Y′) = +48 days · lead from (X): 199 days
  - Judge: All three AZV Donnsberggruppe calls describe the same Ertüchtigung/Erweiterung of the existing treatment plant, so I chose the lowest-numbered (earliest) of them, ted:418425-2026, though the snippets don't name Allmannshofen explicitly.

### h9: A renewable energy park or offshore wind project receives a building permit and grid agreement

- **Hypothesis h9:** A renewable energy park or offshore wind project receives a building permit and grid agreement
  - Chain: Permit granted for solar, wind or battery park → Developer signs turnkey or EPC agreements → Contractors and cable installers mobilised → Civil works, foundations and cable routes tendered by developers or grid operators
- **Signal (X)** (x = 2026-03-26): [Prior administrative authorisation for Osa Mayor wind park (28 MW)](https://www.boa.aragon.es/cgi-bin/EBOA/BRSCGI?CMD=VEROBJ&MLKOB=1441536510505&type=pdf) · Energía Inagotable de Osa Mayor SL (granted via Gobierno de Aragón / Dirección General de Política Energética y Minas), Aragón, Spain
  > por la que se otorga a Energía Inagotable de Osa Mayor SL, autorización administrativa previa para el parque eólico Osa Mayor, de 28 MW de
  - Researcher: confidence 60%. One concrete, dated Spanish event fits: an Aragonese official bulletin (BOA) published 2026-03-26 grants prior administrative authorisation for the 28 MW Osa Mayor wind park to Energía Inagotable de Osa Mayor SL. It is a named site above 20 MW, but it is an authorisation rather than a building permit, and I could not confirm a grid agreement or the tender chain because the PDF could not be read. The German results were only pending applications or unrelated.
- **Forecast (Y′)** (frozen 2026-11-29 10:17:40 UTC): Energía Inagotable de Osa Mayor SL will tender “Civil works, foundations, access roads and cable routes for the 28 MW Osa Mayor wind park”
  - Y′ = 2026-03-26 + 90 d (expert median) = **2026-06-24**, interval 2026-05-10 … 2026-08-08, confidence 15%
  - CPV 45251000, 45231000 · (Y) searched by “Osa Mayor”, “parque eólico”
  - Place: Calle de la Osa Mayor, Valdefierro, Oliver-Valdefierro (city, geocoded from “Osa Mayor, Aragón”, 41.6392, -0.9326)
- **Actual tender (Y):** — No match
  - Judge: None of the notices is from Energía Inagotable de Osa Mayor SL or concerns civil works for the Osa Mayor wind park; all are from unrelated buyers and subjects.

### h7: A government approves defence infrastructure investment, such as bases, barracks or depots

- **Hypothesis h7:** A government approves defence infrastructure investment, such as bases, barracks or depots
  - Chain: Defence ministry approves multi-year infrastructure plan → Military property authorities allocate land and budget → Feasibility studies and design contracts issued → Construction tenders for barracks, depots and training facilities
- **Signal (X)** (x = 2026-02-22): [Bundesheer: about 473 million euros for military infrastructure in 2026](https://www.finanzenonline.at/aussendung/bundesheer-rund-473-millionen-fuer-die-militaerische-infrastruktur-2026/) · Bundesministerium für Landesverteidigung (Austrian Ministry of Defence), Austria (nine Länder, incl. Villach, Wels, Bruckneudorf)
  > Mit einem Gesamtvolumen von rund 473 Millionen Euro wird die militärische Infrastruktur 2026 bundesweit modernisiert und erweitert.
  - Researcher: confidence 65%. Two concrete, dated ministry-level budget decisions name specific bases: Austria's Bundesheer 2026 infrastructure package (Hensel Kaserne Villach, Hessen Kaserne Wels, Benedek Kaserne) and Poland's 2026 line of 735 mln zł for US-related base projects (Poznań, Powidz, Żagań, Świętoszów, Toruń). Both fit the chain, but many Polish projects were already under way, and the Austrian projects are partly modernisation. Germany's search returned nothing concrete for the window.
- **Forecast (Y′)** (frozen 2026-11-29 10:17:44 UTC): Bundesministerium für Landesverteidigung (Austrian Ministry of Defence) will tender “Construction works for modernisation and expansion of Bundesheer military infrastructure (barracks, depots, training facilities) under the 2026 package of about 473 million euros”
  - Y′ = 2026-02-22 + 150 d (expert median) = **2026-07-22**, interval 2026-05-08 … 2026-10-05, confidence 14%
  - CPV 45210000, 45215000 · (Y) searched by “Hensel Kaserne”, “Hessen Kaserne”, “Benedek Kaserne”
  - Place: Vienna, Austria (city, geocoded from “Wien”, 48.2084, 16.3725)
- **Actual tender (Y):** — No match
  - Judge: None of the notices comes from the Austrian Ministry of Defence (BMLV) or concerns Bundesheer military infrastructure construction; the closest candidates are other buyers' construction or defence-equipment tenders.

- **Hypothesis h7:** A government approves defence infrastructure investment, such as bases, barracks or depots
  - Chain: Defence ministry approves multi-year infrastructure plan → Military property authorities allocate land and budget → Feasibility studies and design contracts issued → Construction tenders for barracks, depots and training facilities
- **Signal (X)** (x = 2026-01-08): [Poland: 2.4 bn zł spent and 735 mln zł planned for 2026 on bases for allies](https://www.bankier.pl/wiadomosc/Od-Redzikowa-po-Wroclaw-Polska-wydaje-2-4-mld-zl-na-bazy-dla-sojusznikow-9065446.html) · Ministerstwo Obrony Narodowej (Polish MoD), Inspektorat Wsparcia Sił Zbrojnych, Poznań, Powidz, Żagań, Świętoszów, Toruń, Wrocław-Strachowice, Łask, Mirosławiec, Lubliniec
  > w 2026 roku przewidziano kolejne 735 mln zł.
  - Researcher: confidence 65%. Two concrete, dated ministry-level budget decisions name specific bases: Austria's Bundesheer 2026 infrastructure package (Hensel Kaserne Villach, Hessen Kaserne Wels, Benedek Kaserne) and Poland's 2026 line of 735 mln zł for US-related base projects (Poznań, Powidz, Żagań, Świętoszów, Toruń). Both fit the chain, but many Polish projects were already under way, and the Austrian projects are partly modernisation. Germany's search returned nothing concrete for the window.
- **Forecast (Y′)** (frozen 2026-11-29 10:17:42 UTC): Ministerstwo Obrony Narodowej (Inspektorat Wsparcia Sił Zbrojnych) will tender “Construction works for military bases, barracks, depots and training facilities for allied infrastructure projects in Poland”
  - Y′ = 2026-01-08 + 357 d (date stated in the source) = **2026-12-31**, interval 2026-10-17 … 2027-03-16, confidence 29%
  - CPV 45215000, 45210000 · (Y) searched by “Powidz”, “Żagań”, “Świętoszów”
  - Place: Poznan, Greater Poland Voivodeship, Poland (city, geocoded from “Poznań, Wielkopolskie”, 52.4083, 16.9335)
- **Actual tender (Y):** — No match
  - Judge: None of the notices is from the Polish MoD or its Inspektorat Wsparcia Sił Zbrojnych, and none is for construction works on allied base infrastructure in Poland; the closest defence notices are from the Dutch and UK ministries and cover different subjects.

## Other hypotheses

| | Hypothesis | Prior | Research |
|---|---|---|---|
| h8 | A grid operator approves a large new connection for a data centre or industrial plant | 70% | not researched |
| h10 | Social housing programme is funded and municipal land is allocated to a public housing company | 75% | not researched |
| h11 | A stadium or sports arena licence or upgrade requirement is imposed on a club | 65% | not researched |
| h12 | A public hospital reorganisation or regional health plan is approved, including new building capacity | 70% | not researched |
| h13 | A regional government awards a broadband or fibre subsidy that requires civil works for ducts | 70% | not researched |
| h14 | A chemical, hydrogen or industrial plant makes a final investment decision | 70% | not researched |
| h15 | A bridge or tunnel crossing agreement is signed between two states or regions | 65% | not researched |
| h16 | Contractor insolvency leaves public works unfinished and forces re-tendering | 65% | not researched |
| h17 | A heritage building is approved for restoration or conversion into a public use | 60% | not researched |
| h18 | A landfill or contaminated site is ordered to be closed or remediated | 65% | not researched |
| h19 | A port or marine works project receives environmental approval and expansion funding | 60% | not researched |
| h20 | A municipality closes or merges schools and decides to build one new consolidated school | 70% | not researched |
