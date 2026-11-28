# Dataset reader (DuckDB)

Reads the Viran Hugging Face dataset (`notices.parquet`, `documents.parquet`) with
DuckDB. Nothing is imported or copied: an in-memory DuckDB holds only **views** over
the parquet files, and every query reads the files directly.

## Setup

1. Accept the terms on https://huggingface.co/datasets/viran-ai/win-before-the-tender-drops
2. `hf auth login`, then from the repo root:
   `hf download viran-ai/win-before-the-tender-drops --repo-type dataset --include "data/*" --local-dir .`
   (puts `notices.parquet` and `documents.parquet` into `<repo>/data`)
3. Elsewhere (e.g. a server), set `POTUZHNI_PARQUET_DIR` to the folder with the two parquet files.

The dataset folder is git-ignored: it carries a research licence and buyers' personal data.

## Views (`dataset-db.ts`)

| View        | One row per                                                                                |
| ----------- | ------------------------------------------------------------------------------------------ |
| `notices`   | published notice (rows without a type/date dropped)                                        |
| `tenders`   | procedure (`tender_id`) with its notice history                                            |
| `lots`      | lot, unnested from notices, with `contract_start` / `contract_end`                         |
| `awards`    | award, unnested, with winner and `tenders_received` (bid count)                            |
| `ted_extra` | notice with TED eForms fields: `eu_funds`, `framework`, `renewal_max`, `duration_end`, ... |
| `documents` | document file with extracted `text` (`--- page N ---` markers in PDFs)                     |

## Read functions (`dataset-reader.ts`)

`getOverview`, `searchNotices`, `getTender`, `findExpiringContracts`,
`findSingleBidAwards`, `searchDocuments`, `getDocumentText`, `runReadOnlySql`.
Use these from routes and agent tools.

## HTTP (`routes/dataset.ts`)

```
GET  /api/dataset/overview
GET  /api/dataset/notices?q=&country=&type=&cpv=&buyer=&buyerId=&from=&to=&limit=
GET  /api/dataset/tenders/:tenderId
GET  /api/dataset/contracts/expiring?from=&to=&country=&cpv=&singleBid=true&limit=
GET  /api/dataset/awards/single-bid?country=&cpv=&from=&limit=
GET  /api/dataset/documents/search?q=&tenderId=&limit=
GET  /api/dataset/documents/:documentId?offset=&length=
POST /api/dataset/sql   {"sql": "SELECT ...", "limit": 200}
```

Dates are `YYYY-MM-DD`, `cpv` is a CPV code prefix (`33` = medical equipment).

## Smoke test

`pnpm nx run backend:dataset-try --outputStyle=stream` runs every read function once.

## Safety

`/sql` accepts exactly one `SELECT`. DuckDB may only read files inside the parquet
folder (`allowed_directories` + `enable_external_access = false`), and the settings
are locked so a query cannot change them.
