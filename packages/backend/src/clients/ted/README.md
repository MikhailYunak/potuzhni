# TED Search API client

Live EU procurement notices from [TED](https://ted.europa.eu). Anonymous, no API key.
Spec: `https://api.ted.europa.eu/api-v3.yaml` (Swagger UI: https://api.ted.europa.eu/swagger).
Agent tools over it: `src/tools/ted.ts` (`tedTools`).

## Endpoint and limits

`POST https://api.ted.europa.eu/v3/notices/search` with `{ query, fields, limit, page, scope, ... }`.

- At most 250 notices per page, and `fields × limit` must be ≤ 10,000.
- PAGE_NUMBER mode returns at most 15,000 notices per query. ITERATION mode
  (`iterateTedNotices`) has no cap.
- `scope`: `ALL` (default), `ACTIVE` (still open), or `LATEST` (current OJ S issue).
- No rate-limit headers are sent, but about 10 quick requests in a row get a 429. The
  client runs one request at a time, `TED_MIN_INTERVAL_MS` apart (default 1000), and
  retries 429/5xx twice.
- A 400 comes back as `TedApiError` with TED's message and type, e.g. `QUERY_SYNTAX_ERROR`
  or `QUERY_UNKNOWN_FIELD`.

## Expert query syntax (verified live)

```
buyer-country=FIN                      classification-cpv IN (48* 72*)
notice-type IN (cn-standard pin-only)  notice-title~"cloud"   FT~"cloud"
publication-date>=today(-7)            contract-duration-end-date-lot>=20270101
A AND (B OR C) AND NOT D               ... SORT BY publication-date DESC   (ASC is rejected)
```

Countries are ISO-3 in TED (`FIN`); `buildTedQuery` accepts ISO-2 (`FI`) and maps it.
The code list is not hardcoded: `countries.ts` loads all 249 ISO 3166-1 countries once from a
public JSON ([lukes/ISO-3166-Countries-with-Regional-Codes](https://github.com/lukes/ISO-3166-Countries-with-Regional-Codes),
no key; override with `COUNTRY_CODES_URL`). Only the EU aliases `EL` (Greece) and `UK` are added.
If the list can't be loaded, ISO-3 input still works and `buyerCountry` stays ISO-3.
Prefer `buildTedQuery(filters)` over hand-written queries.

## Functions (`index.ts`)

| Function                            | What                                           |
| ----------------------------------- | ---------------------------------------------- |
| `searchTedNotices(filters, opts)`   | Structured filters -> normalised `TedNotice[]` |
| `searchTedByQuery(query, opts)`     | Raw expert query                               |
| `getTedNotice('825248-2026')`       | One notice by publication number               |
| `getTedProcedure(procedureId)`      | All notices of one procedure, oldest first     |
| `checkTedQuery(query)`              | Syntax check only (null = valid)               |
| `iterateTedNotices(filters, max)`   | Bulk pull in pages of 250 (backtests)          |
| `tedSearch(request)` / `tedIterate` | Low-level, raw field maps                      |

## Field quirks handled by `normalizeTedNotice`

- Numbers arrive as strings, dates carry a zone (`2026-12-11Z`), and lot fields are arrays.
- Text fields are i18n objects. English is used if present, else the original language.
- Bids per lot = `received-submissions-type-val` where `received-submissions-type-code`
  is `tenders` (`t-med`, `t-sme` and others are subsets). `tendersReceived: [1]` = single bid.
- `buyerCountry` is converted back to ISO-2 to match the Viran dataset.

## Smoke test

`pnpm nx run backend:ted-try --outputStyle=stream`

Env: `TED_MIN_INTERVAL_MS` (default 1000), `TED_TIMEOUT_MS` (default 20000),
`COUNTRY_CODES_URL` (optional).
