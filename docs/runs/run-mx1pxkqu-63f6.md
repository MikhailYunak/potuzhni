# POTUZHNI run run-mx1pxkqu-63f6

| Sphere | Domain | Countries | As-of date (C) | Started | Cost |
|---|---|---|---|---|---|
| CPV 45 · Construction work | — | Finland | 2026-05-01 | 2026-11-29 10:50 UTC | $0.0075 |

**Pipeline:** 1 hypotheses → 1 researched → 1 kept → 6 signals (X) → 6 forecasts (Y′, frozen) → 2 hit · 1 early · 0 late · 2 no match · 1 due before C · 0 not due yet · 0 without a tender source.

Rules: signals (X) are published before the as-of date (C) (checked by code against the source); forecasts are saved before any tender after (C) is read; the actual tender (Y) is the first public notice of the matching project (TED or the dataset) after (C).

## Proven cases (3)

### Helsingin kaupunki, kaupunkiympäristön toimiala: Construction of a replacement building for Päiväkoti Kontula kindergarten as a full-contract (kokonaisurakka) project

- **Hypothesis src-plan:** A buyer publishes a prior information notice: an official plan to procure (TED)
  - Chain: Prior information notice published → Market consultation or design → Call for competition
- **Signal (X)** (x = 2026-04-30): [Finland – Construction work – ENNAKKOILMOITUS: Päiväkoti Kontula, korvaava uudisrakennus, kokonaisurakka](https://ted.europa.eu/en/notice/-/detail/299988-2026) · Helsingin kaupunki, kaupunkiympäristön toimiala, HELSINGIN KAUPUNKI
  > Tämä ilmoitus on ennakkoilmoitus. Tämä ilmoitus ei ole hankintailmoitus, tarjouspyyntö eikä ilmoituksen julkaisulla aloiteta tarjouskilpailua. Ennakkoilmoituksen on tarkoitus antaa markkinoille ennalta tietoa tulevasta hankinnasta. Helsingin kaupunki suunnittelee päiväkoti Kontulan korvaavan uudisrakennuksen toteuttamista kokonaisurakkana. Helsingin Mellunkylän kaupunginosassa (Naapurintie 14, 009
  - Researcher: confidence 77%. 20 official TED prior information notices before C; the analyst picked 6: Tampereen Tilapalvelut is preparing building and HVAC works contracts for the Kämmenniemen koulun perusparannus ja laajennus, phase 1, divided into separate contracts. Jyväskylän kaupunki's prior information notice announces a construction contract tender for the Kauramäen päiväkotikoulu and gym hall project. Tampereen Tilapalvelut plans a movable interim school building of about 3300 m² for Kalevanpuisto, to be in use in 2027. Helsingin kaupunki's prior information notice covers a full-contract (kokonaisurakka) construction project for the Päiväkoti Kontula replacement building; a duplicate notice (293531-2026) also exists. Gradia is re-tendering the Harju A1 campus space modification works (CPV 45300000), after an earlier tender was cancelled. Lahden kaupunki is preparing construction of a new business area in Kujala, including streets, traffic arrangements and water supply, though the timing is less defined.
- **Forecast (Y′)** (frozen 2026-11-29 10:51:01 UTC): Helsingin kaupunki, kaupunkiympäristön toimiala will tender “Construction of a replacement building for Päiväkoti Kontula kindergarten as a full-contract (kokonaisurakka) project”
  - Y′ = 2026-04-30 + 56 d (historical median, n=20) = **2026-06-25**, interval 2026-05-26 … 2026-07-25, confidence 46%
  - CPV 45214000, 45000000 · (Y) searched by “Kontula”, “Mellunkylä”, “Naapurintie”
  - Place: 14, Naapurintie, Kontula (address, geocoded from “Naapurintie 14, Helsinki, Uusimaa”, 60.2352, 25.0865)
- **Actual tender (Y):** ✅ Hit: [ted:454264-2026](https://ted.europa.eu/en/notice/-/detail/454264-2026) (call for competition), 2026-07-02, Helsingin kaupunki, kaupunkiympäristön toimiala: “Finland – Construction work – Kontulan päiväkoti, korvaava uudisrakennus, kokonaisurakka”
  - Error (Y) − (Y′) = +7 days · lead from (X): 63 days
  - Judge: The earliest notice for the Kontula kindergarten replacement full-contract project is ted:454264-2026, published 2026-07-02 by the same Helsinki city environment division, so it is the predicted tender.

### Jyväskylän kaupunki: Construction contract (KVR design-build) for the Kauramäen päiväkotikoulu daycare, school and gym hall building in Jyväskylä

- **Hypothesis src-plan:** A buyer publishes a prior information notice: an official plan to procure (TED)
  - Chain: Prior information notice published → Market consultation or design → Call for competition
- **Signal (X)** (x = 2026-03-16): [Finland – Construction work – TIPA / Kauramäen päiväkotikoulu + liikuntasali](https://ted.europa.eu/en/notice/-/detail/178950-2026) · Jyväskylän kaupunki, Jyväskylä
  > ENNAKKOILMOITUS URAKKAKILPAILUTUKSESTA Kauramäen päiväkotikouluun suunnitellaan varhaiskasvatuksen, perusopetuksen ja liikuntapalveluiden tiloja. Varhaiskasvatuksen tilat mitoitetaan 10 hoitajatyöparille ja perusopetuksen tilat kahdeksan perusopetusryhmälle. Rakennuksen suuri liikuntasali ja taitosali palvelevat iltaisin urheiluseuroja ja liikuntaharrasteryhmiä. Hanke toteutetaan teknisenä KVR-ura
  - Researcher: confidence 77%. 20 official TED prior information notices before C; the analyst picked 6: Tampereen Tilapalvelut is preparing building and HVAC works contracts for the Kämmenniemen koulun perusparannus ja laajennus, phase 1, divided into separate contracts. Jyväskylän kaupunki's prior information notice announces a construction contract tender for the Kauramäen päiväkotikoulu and gym hall project. Tampereen Tilapalvelut plans a movable interim school building of about 3300 m² for Kalevanpuisto, to be in use in 2027. Helsingin kaupunki's prior information notice covers a full-contract (kokonaisurakka) construction project for the Päiväkoti Kontula replacement building; a duplicate notice (293531-2026) also exists. Gradia is re-tendering the Harju A1 campus space modification works (CPV 45300000), after an earlier tender was cancelled. Lahden kaupunki is preparing construction of a new business area in Kujala, including streets, traffic arrangements and water supply, though the timing is less defined.
- **Forecast (Y′)** (frozen 2026-11-29 10:51:01 UTC): Jyväskylän kaupunki will tender “Construction contract (KVR design-build) for the Kauramäen päiväkotikoulu daycare, school and gym hall building in Jyväskylä”
  - Y′ = 2026-03-16 + 56 d (historical median, n=20) = **2026-05-11**, interval 2026-04-11 … 2026-06-10, confidence 46%
  - CPV 45214200, 45210000 · (Y) searched by “Kauramäen”, “päiväkotikoulu”, “liikuntasali”
  - Place: Jyväskylä, Jyväskylä sub-region, Central Finland (city, geocoded from “Jyväskylä, Keski-Suomi”, 62.2417, 25.7496)
- **Actual tender (Y):** ✅ Hit: [hilma:FI:48633_20260510](https://www.hankintailmoitukset.fi/fi/public/procedure/29058/enotice/48633/) (call for competition), 2026-05-10, Jyväskylän kaupunki: “TIPA / Kauramäen päiväkotikoulu + sisäliikuntasali, tekninen KVR-urakka”
  - Error (Y) − (Y′) = -1 days · lead from (X): 55 days
  - Judge: The earliest notice (2026-05-10) is Jyväskylän kaupunki's KVR construction tender for the same Kauramäen päiväkotikoulu + sisäliikuntasali project, falling within the forecast window; the later TED copy (ted:323659-2026) is the same tender and the architectural services notices are design-only.

### Tampereen Tilapalvelut Oy: Design-and-build contract for a movable interim school building (about 3300 m²) at Kalevanpuisto, Tampere, to be leased to the buyer

- **Hypothesis src-plan:** A buyer publishes a prior information notice: an official plan to procure (TED)
  - Chain: Prior information notice published → Market consultation or design → Call for competition
- **Signal (X)** (x = 2026-04-10): [Finland – Construction work – Kalevanpuiston siirtokelpoinen väistötila](https://ted.europa.eu/en/notice/-/detail/244830-2026) · Tampereen Tilapalvelut Oy, Tampere
  > Kalevanpuiston siirtokelpoinen väistötila toimisi Tampereen alueen koulujen väistötilana. Alustava arvio rakennuksen koosta on noin 3300 brm^2. Rakennus on tarkoitus ottaa käyttöön vuonna 2027. Tarjoaja suunnittelee urakka-asiakirjojen perusteella rakennuksen, hakee rakennusluvan ja rakentaa. Investointi laskutetaan tilaajalta vuokrana. Alustavasti tilalle on tarvetta noin 5 vuodeksi. Kalevanpuist
  - Researcher: confidence 77%. 20 official TED prior information notices before C; the analyst picked 6: Tampereen Tilapalvelut is preparing building and HVAC works contracts for the Kämmenniemen koulun perusparannus ja laajennus, phase 1, divided into separate contracts. Jyväskylän kaupunki's prior information notice announces a construction contract tender for the Kauramäen päiväkotikoulu and gym hall project. Tampereen Tilapalvelut plans a movable interim school building of about 3300 m² for Kalevanpuisto, to be in use in 2027. Helsingin kaupunki's prior information notice covers a full-contract (kokonaisurakka) construction project for the Päiväkoti Kontula replacement building; a duplicate notice (293531-2026) also exists. Gradia is re-tendering the Harju A1 campus space modification works (CPV 45300000), after an earlier tender was cancelled. Lahden kaupunki is preparing construction of a new business area in Kujala, including streets, traffic arrangements and water supply, though the timing is less defined.
- **Forecast (Y′)** (frozen 2026-11-29 10:51:02 UTC): Tampereen Tilapalvelut Oy will tender “Design-and-build contract for a movable interim school building (about 3300 m²) at Kalevanpuisto, Tampere, to be leased to the buyer”
  - Y′ = 2026-04-10 + 173 d (date stated in the source) = **2026-09-30**, interval 2026-07-02 … 2026-12-29, confidence 39%
  - CPV 45210000, 45000000 · (Y) searched by “Kalevanpuisto”, “väistötila”
  - Place: Tampere, Tampere sub-region, Pirkanmaa (city, geocoded from “Tampere, Pirkanmaa”, 61.4978, 23.7616)
- **Actual tender (Y):** 🟡 Early: [ted:326486-2026](https://ted.europa.eu/en/notice/-/detail/326486-2026) (call for competition), 2026-05-12, Tampereen Tilapalvelut Oy: “Finland – Construction work – Kalevanpuiston siirtokelpoinen väistötila”
  - Error (Y) − (Y′) = -141 days · lead from (X): 32 days
  - Judge: The notice is from the same buyer, Tampereen Tilapalvelut Oy, and is for the same movable interim school building at Kalevanpuisto, Tampere, so it is the predicted purchase.

## Kept hypotheses

### src-plan: A buyer publishes a prior information notice: an official plan to procure (TED)

- **Hypothesis src-plan:** A buyer publishes a prior information notice: an official plan to procure (TED)
  - Chain: Prior information notice published → Market consultation or design → Call for competition
- **Signal (X)** (x = 2026-02-04): [Finland – Construction work – Kämmenniemen koulun perusparannus ja laajennus vaihe 1 rakennus- ja talotekniikkaurakat](https://ted.europa.eu/en/notice/-/detail/81091-2026) · Tampereen Tilapalvelut Oy, TAMPERE
  > Kämmenniemen koulun perusparannus ja laajennus vaihe 1 rakennus- ja talotekniikkaurakat jaettuna urakkana.
  - Researcher: confidence 77%. 20 official TED prior information notices before C; the analyst picked 6: Tampereen Tilapalvelut is preparing building and HVAC works contracts for the Kämmenniemen koulun perusparannus ja laajennus, phase 1, divided into separate contracts. Jyväskylän kaupunki's prior information notice announces a construction contract tender for the Kauramäen päiväkotikoulu and gym hall project. Tampereen Tilapalvelut plans a movable interim school building of about 3300 m² for Kalevanpuisto, to be in use in 2027. Helsingin kaupunki's prior information notice covers a full-contract (kokonaisurakka) construction project for the Päiväkoti Kontula replacement building; a duplicate notice (293531-2026) also exists. Gradia is re-tendering the Harju A1 campus space modification works (CPV 45300000), after an earlier tender was cancelled. Lahden kaupunki is preparing construction of a new business area in Kujala, including streets, traffic arrangements and water supply, though the timing is less defined.
- **Forecast (Y′)** (frozen 2026-11-29 10:51:01 UTC): Tampereen Tilapalvelut Oy will tender “Call for competition for building and HVAC works contracts for the Kämmenniemen koulun perusparannus ja laajennus, phase 1, divided into separate contracts”
  - Y′ = 2026-02-04 + 56 d (historical median, n=20) = **2026-04-01**, interval 2026-03-02 … 2026-05-01, confidence 46%
  - CPV 45214200, 45331000 · (Y) searched by “Kämmenniemen”, “Kämmenniemen koulun”, “perusparannus”
  - Place: Kämmenniemi, Pohjoinen suuralue, Tampere (address, geocoded from “Kämmenniemi, Tampere, Pirkanmaa”, 61.6280, 23.8394)
- **Actual tender (Y):** — No match
  - Judge: No listed notice covers the Kämmenniemi school renovation and extension; the Tampereen Tilapalvelut notices are for Pyynikin school, Kalevanpuisto and a bus depot, and the Mankala school notice is from a different buyer.

- **Hypothesis src-plan:** A buyer publishes a prior information notice: an official plan to procure (TED)
  - Chain: Prior information notice published → Market consultation or design → Call for competition
- **Signal (X)** (x = 2026-03-16): [Finland – Construction work – TIPA / Kauramäen päiväkotikoulu + liikuntasali](https://ted.europa.eu/en/notice/-/detail/178950-2026) · Jyväskylän kaupunki, Jyväskylä
  > ENNAKKOILMOITUS URAKKAKILPAILUTUKSESTA Kauramäen päiväkotikouluun suunnitellaan varhaiskasvatuksen, perusopetuksen ja liikuntapalveluiden tiloja. Varhaiskasvatuksen tilat mitoitetaan 10 hoitajatyöparille ja perusopetuksen tilat kahdeksan perusopetusryhmälle. Rakennuksen suuri liikuntasali ja taitosali palvelevat iltaisin urheiluseuroja ja liikuntaharrasteryhmiä. Hanke toteutetaan teknisenä KVR-ura
  - Researcher: confidence 77%. 20 official TED prior information notices before C; the analyst picked 6: Tampereen Tilapalvelut is preparing building and HVAC works contracts for the Kämmenniemen koulun perusparannus ja laajennus, phase 1, divided into separate contracts. Jyväskylän kaupunki's prior information notice announces a construction contract tender for the Kauramäen päiväkotikoulu and gym hall project. Tampereen Tilapalvelut plans a movable interim school building of about 3300 m² for Kalevanpuisto, to be in use in 2027. Helsingin kaupunki's prior information notice covers a full-contract (kokonaisurakka) construction project for the Päiväkoti Kontula replacement building; a duplicate notice (293531-2026) also exists. Gradia is re-tendering the Harju A1 campus space modification works (CPV 45300000), after an earlier tender was cancelled. Lahden kaupunki is preparing construction of a new business area in Kujala, including streets, traffic arrangements and water supply, though the timing is less defined.
- **Forecast (Y′)** (frozen 2026-11-29 10:51:01 UTC): Jyväskylän kaupunki will tender “Construction contract (KVR design-build) for the Kauramäen päiväkotikoulu daycare, school and gym hall building in Jyväskylä”
  - Y′ = 2026-03-16 + 56 d (historical median, n=20) = **2026-05-11**, interval 2026-04-11 … 2026-06-10, confidence 46%
  - CPV 45214200, 45210000 · (Y) searched by “Kauramäen”, “päiväkotikoulu”, “liikuntasali”
  - Place: Jyväskylä, Jyväskylä sub-region, Central Finland (city, geocoded from “Jyväskylä, Keski-Suomi”, 62.2417, 25.7496)
- **Actual tender (Y):** ✅ Hit: [hilma:FI:48633_20260510](https://www.hankintailmoitukset.fi/fi/public/procedure/29058/enotice/48633/) (call for competition), 2026-05-10, Jyväskylän kaupunki: “TIPA / Kauramäen päiväkotikoulu + sisäliikuntasali, tekninen KVR-urakka”
  - Error (Y) − (Y′) = -1 days · lead from (X): 55 days
  - Judge: The earliest notice (2026-05-10) is Jyväskylän kaupunki's KVR construction tender for the same Kauramäen päiväkotikoulu + sisäliikuntasali project, falling within the forecast window; the later TED copy (ted:323659-2026) is the same tender and the architectural services notices are design-only.

- **Hypothesis src-plan:** A buyer publishes a prior information notice: an official plan to procure (TED)
  - Chain: Prior information notice published → Market consultation or design → Call for competition
- **Signal (X)** (x = 2026-04-10): [Finland – Construction work – Kalevanpuiston siirtokelpoinen väistötila](https://ted.europa.eu/en/notice/-/detail/244830-2026) · Tampereen Tilapalvelut Oy, Tampere
  > Kalevanpuiston siirtokelpoinen väistötila toimisi Tampereen alueen koulujen väistötilana. Alustava arvio rakennuksen koosta on noin 3300 brm^2. Rakennus on tarkoitus ottaa käyttöön vuonna 2027. Tarjoaja suunnittelee urakka-asiakirjojen perusteella rakennuksen, hakee rakennusluvan ja rakentaa. Investointi laskutetaan tilaajalta vuokrana. Alustavasti tilalle on tarvetta noin 5 vuodeksi. Kalevanpuist
  - Researcher: confidence 77%. 20 official TED prior information notices before C; the analyst picked 6: Tampereen Tilapalvelut is preparing building and HVAC works contracts for the Kämmenniemen koulun perusparannus ja laajennus, phase 1, divided into separate contracts. Jyväskylän kaupunki's prior information notice announces a construction contract tender for the Kauramäen päiväkotikoulu and gym hall project. Tampereen Tilapalvelut plans a movable interim school building of about 3300 m² for Kalevanpuisto, to be in use in 2027. Helsingin kaupunki's prior information notice covers a full-contract (kokonaisurakka) construction project for the Päiväkoti Kontula replacement building; a duplicate notice (293531-2026) also exists. Gradia is re-tendering the Harju A1 campus space modification works (CPV 45300000), after an earlier tender was cancelled. Lahden kaupunki is preparing construction of a new business area in Kujala, including streets, traffic arrangements and water supply, though the timing is less defined.
- **Forecast (Y′)** (frozen 2026-11-29 10:51:02 UTC): Tampereen Tilapalvelut Oy will tender “Design-and-build contract for a movable interim school building (about 3300 m²) at Kalevanpuisto, Tampere, to be leased to the buyer”
  - Y′ = 2026-04-10 + 173 d (date stated in the source) = **2026-09-30**, interval 2026-07-02 … 2026-12-29, confidence 39%
  - CPV 45210000, 45000000 · (Y) searched by “Kalevanpuisto”, “väistötila”
  - Place: Tampere, Tampere sub-region, Pirkanmaa (city, geocoded from “Tampere, Pirkanmaa”, 61.4978, 23.7616)
- **Actual tender (Y):** 🟡 Early: [ted:326486-2026](https://ted.europa.eu/en/notice/-/detail/326486-2026) (call for competition), 2026-05-12, Tampereen Tilapalvelut Oy: “Finland – Construction work – Kalevanpuiston siirtokelpoinen väistötila”
  - Error (Y) − (Y′) = -141 days · lead from (X): 32 days
  - Judge: The notice is from the same buyer, Tampereen Tilapalvelut Oy, and is for the same movable interim school building at Kalevanpuisto, Tampere, so it is the predicted purchase.

- **Hypothesis src-plan:** A buyer publishes a prior information notice: an official plan to procure (TED)
  - Chain: Prior information notice published → Market consultation or design → Call for competition
- **Signal (X)** (x = 2026-04-30): [Finland – Construction work – ENNAKKOILMOITUS: Päiväkoti Kontula, korvaava uudisrakennus, kokonaisurakka](https://ted.europa.eu/en/notice/-/detail/299988-2026) · Helsingin kaupunki, kaupunkiympäristön toimiala, HELSINGIN KAUPUNKI
  > Tämä ilmoitus on ennakkoilmoitus. Tämä ilmoitus ei ole hankintailmoitus, tarjouspyyntö eikä ilmoituksen julkaisulla aloiteta tarjouskilpailua. Ennakkoilmoituksen on tarkoitus antaa markkinoille ennalta tietoa tulevasta hankinnasta. Helsingin kaupunki suunnittelee päiväkoti Kontulan korvaavan uudisrakennuksen toteuttamista kokonaisurakkana. Helsingin Mellunkylän kaupunginosassa (Naapurintie 14, 009
  - Researcher: confidence 77%. 20 official TED prior information notices before C; the analyst picked 6: Tampereen Tilapalvelut is preparing building and HVAC works contracts for the Kämmenniemen koulun perusparannus ja laajennus, phase 1, divided into separate contracts. Jyväskylän kaupunki's prior information notice announces a construction contract tender for the Kauramäen päiväkotikoulu and gym hall project. Tampereen Tilapalvelut plans a movable interim school building of about 3300 m² for Kalevanpuisto, to be in use in 2027. Helsingin kaupunki's prior information notice covers a full-contract (kokonaisurakka) construction project for the Päiväkoti Kontula replacement building; a duplicate notice (293531-2026) also exists. Gradia is re-tendering the Harju A1 campus space modification works (CPV 45300000), after an earlier tender was cancelled. Lahden kaupunki is preparing construction of a new business area in Kujala, including streets, traffic arrangements and water supply, though the timing is less defined.
- **Forecast (Y′)** (frozen 2026-11-29 10:51:01 UTC): Helsingin kaupunki, kaupunkiympäristön toimiala will tender “Construction of a replacement building for Päiväkoti Kontula kindergarten as a full-contract (kokonaisurakka) project”
  - Y′ = 2026-04-30 + 56 d (historical median, n=20) = **2026-06-25**, interval 2026-05-26 … 2026-07-25, confidence 46%
  - CPV 45214000, 45000000 · (Y) searched by “Kontula”, “Mellunkylä”, “Naapurintie”
  - Place: 14, Naapurintie, Kontula (address, geocoded from “Naapurintie 14, Helsinki, Uusimaa”, 60.2352, 25.0865)
- **Actual tender (Y):** ✅ Hit: [ted:454264-2026](https://ted.europa.eu/en/notice/-/detail/454264-2026) (call for competition), 2026-07-02, Helsingin kaupunki, kaupunkiympäristön toimiala: “Finland – Construction work – Kontulan päiväkoti, korvaava uudisrakennus, kokonaisurakka”
  - Error (Y) − (Y′) = +7 days · lead from (X): 63 days
  - Judge: The earliest notice for the Kontula kindergarten replacement full-contract project is ted:454264-2026, published 2026-07-02 by the same Helsinki city environment division, so it is the predicted tender.

- **Hypothesis src-plan:** A buyer publishes a prior information notice: an official plan to procure (TED)
  - Chain: Prior information notice published → Market consultation or design → Call for competition
- **Signal (X)** (x = 2026-02-09): [Finland – Construction work – Harju A1 tilamuutokset](https://ted.europa.eu/en/notice/-/detail/92334-2026) · Jyväskylän koulutuskuntayhtymä Gradia, Jyväskylä
  > Jyväskylän koulutuskuntayhtymä Gradia kilpailuttaa uudelleen Harjun kampuksen A1 osan tilamuutokset muutetulla sisällöllä aiemman urakkakilpailutuksen keskeytyksen jälkeen muutetulla sisällöllä.
  - Researcher: confidence 77%. 20 official TED prior information notices before C; the analyst picked 6: Tampereen Tilapalvelut is preparing building and HVAC works contracts for the Kämmenniemen koulun perusparannus ja laajennus, phase 1, divided into separate contracts. Jyväskylän kaupunki's prior information notice announces a construction contract tender for the Kauramäen päiväkotikoulu and gym hall project. Tampereen Tilapalvelut plans a movable interim school building of about 3300 m² for Kalevanpuisto, to be in use in 2027. Helsingin kaupunki's prior information notice covers a full-contract (kokonaisurakka) construction project for the Päiväkoti Kontula replacement building; a duplicate notice (293531-2026) also exists. Gradia is re-tendering the Harju A1 campus space modification works (CPV 45300000), after an earlier tender was cancelled. Lahden kaupunki is preparing construction of a new business area in Kujala, including streets, traffic arrangements and water supply, though the timing is less defined.
- **Forecast (Y′)** (frozen 2026-11-29 10:51:03 UTC): Jyväskylän koulutuskuntayhtymä Gradia will tender “Re-tendering of Harju A1 campus space modification (tilamuutokset) construction works”
  - Y′ = 2026-02-09 + 180 d (expert median) − 60 d (Earlier construction tender was cancelled and is being re-tendered with changed content) = **2026-06-09**, interval 2026-03-11 … 2026-09-07, confidence 32%
  - CPV 45300000 · (Y) searched by “Harju”, “A1”, “tilamuutokset”
  - Place: Jyväskylä, Jyväskylä sub-region, Central Finland (city, geocoded from “Jyväskylä, Central Finland”, 62.2417, 25.7496)
- **Actual tender (Y):** — No match
  - Judge: The only notice from Jyväskylän koulutuskuntayhtymä Gradia is a cleaning services tender, not the Harju A1 campus space modification construction works, and no other notice matches the buyer and project.

- **Hypothesis src-plan:** A buyer publishes a prior information notice: an official plan to procure (TED)
  - Chain: Prior information notice published → Market consultation or design → Call for competition
- **Signal (X)** (x = 2026-01-26): [Finland – Works for complete or part construction and civil engineering work – Ennakkoilmoitus: Pippo Eteläinen, yritystoiminta-alueen rakentaminen](https://ted.europa.eu/en/notice/-/detail/55543-2026) · Lahden kaupunki, Lahti
  > Lahden kaupunki (kaupunkiympäristön palvelualue/kaupunkitekniikka) valmistelee uuden yritystoiminta-alueen rakentamista Lahden kaupungin Kujalan kaupunginosaan. Hanke sisältää uuden yritystoiminta-alueen katujen, liikennejärjestelyjen, vesihuollon sekä muun tarvittavan yhdyskuntainfran rakentamisen, sekä alueen tonttien esirakentamisen. Hankkeeseen sisältyy louhintaa, louhinnan määrä on alustavan 
  - Researcher: confidence 77%. 20 official TED prior information notices before C; the analyst picked 6: Tampereen Tilapalvelut is preparing building and HVAC works contracts for the Kämmenniemen koulun perusparannus ja laajennus, phase 1, divided into separate contracts. Jyväskylän kaupunki's prior information notice announces a construction contract tender for the Kauramäen päiväkotikoulu and gym hall project. Tampereen Tilapalvelut plans a movable interim school building of about 3300 m² for Kalevanpuisto, to be in use in 2027. Helsingin kaupunki's prior information notice covers a full-contract (kokonaisurakka) construction project for the Päiväkoti Kontula replacement building; a duplicate notice (293531-2026) also exists. Gradia is re-tendering the Harju A1 campus space modification works (CPV 45300000), after an earlier tender was cancelled. Lahden kaupunki is preparing construction of a new business area in Kujala, including streets, traffic arrangements and water supply, though the timing is less defined.
- **Forecast (Y′)** (frozen 2026-11-29 10:51:05 UTC): Lahden kaupunki will tender “Construction of streets, traffic arrangements, water supply and site preparation including rock excavation for the new Kujala business area”
  - Y′ = 2026-01-26 + 56 d (historical median, n=20) = **2026-03-23**, interval 2026-02-21 … 2026-04-22, confidence 35%
  - CPV 45233000, 45112000 · (Y) searched by “Kujala”, “Kujalan”, “yritystoiminta-alue”
  - Place: Kujala, Lahti, Lahti sub-region (address, geocoded from “Kujala, Lahti, Päijät-Häme”, 60.9533, 25.7370)
- **Actual tender (Y):** — Due before C
  - Judge: The forecast interval ended on 2026-04-22, before C (2026-05-01): the tender would already have been public at C, so it is not a forecast.

## Other hypotheses

| | Hypothesis | Prior | Research |
|---|---|---|---|
