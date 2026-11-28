# Viran TypeScript

Early procurement signals with explicit rules and dated evidence.
This is a focused port of the local Python `viran/` module. It also ports
the quote checks and Obsidian export from `scripts/`. Disclose that code
as pre-existing work in the team submission.

Node.js 24 or newer is required. Python and Atlas are not used at runtime.
SQLite is built into Node.js. Parquet uses the official
[DuckDB Node client](https://duckdb.org/docs/lts/clients/node_neo/overview).
This folder is a separate npm package. The main app and its pnpm lock stay separate.

## Start

```powershell
Set-Location "C:\HAKATON 2\TS-script_buscar"
npm ci
npm run check
npm test
npm start -- demo
npm start -- export data/demo-report.json --demo
npm start -- report --demo --as-of 2026-03-01
npm start -- export-obsidian data/demo-report.json --vault obsidian
```

The demo is synthetic and offline. It has five notices, three source signals,
four rule hits, and three matched rule cases. Two rules flag the same award
and tender, so there are only two unique candidate pairs. The lead times are
599 and 120 days. The third signal has no later tender in the sample.
These examples are tests, not real proof. Real reports exclude demo notices.
No search, AI call or paid request is made by the demo commands.

Data is stored in this folder's `data/viran/viran.sqlite`, outside Git.
Use `--data-dir FOLDER` for a different database. Paths for input and output
are relative to the shell's current folder. Default data paths are relative
to this package, so commands also work from another folder.
The old Python database and its reviews are not copied automatically.

## Live search and AI analysis

```powershell
npm start -- search --engine brave --query "Finland school construction 2026 2027"
npm start -- search --engine serpapi --query "Finland university new laboratory building"
npm start -- search --engine auto
npm start -- search --resume search-RUN_ID
```

These commands make live requests and may use paid quota. A run uses at most
three search requests, six page fetches, one JEV call and one analysis call.
Repeat `--query` up to three times. Without queries, the original three
Finnish university and school queries are used. `auto` selects Brave when
its key is set; otherwise it selects SerpAPI. It does not switch providers
after a failed request. Use `--engine` to select a provider explicitly.

Settings use the process environment first, then this package's local secret
file, then the repository root's `.env`. Existing process values win. To use
another file, add `--env-file FILE`. Values are parsed literally, without
variable expansion or command execution. No secret values are printed.
See `.env.example` for key names. At least one search key and these model
settings are needed:

- `BRAVE_API_KEY` or `SERPAPI_API_KEY`.
- `OPENROUTER_API_KEY` and `OPENROUTER_MODEL` for AI analysis.
- Optional `OPENROUTER_JEV_MODEL` for relevance screening.

If JEV is absent or fails, sources are kept and analysis still runs. A low
score never deletes a source. Up to three sources are sent to analysis,
with at most 7000 text characters per source. The model returns short
English facts, exact quotes, dates and separate purchase hypotheses.
Code validates the response and checks the quotes. A model output can only
create a review candidate. It never confirms a case or invents a later tender.

Results are saved under `data/search-tests/search-RUN_ID/`. Use `--search-dir`
to change that folder. `report.json`, `search.json` and `materials.json` are
kept. Each attempt has its own `attempts/ATTEMPT_ID/` folder with model inputs
and outputs, so retries preserve earlier evidence. Known keys are redacted
from provider echoes before traces are saved. No authorization headers or
SerpAPI request URLs are stored. Provider failures use fixed error codes.

The page fetcher is native TypeScript. It supports HTML, text and JSON.
It removes scripts and navigation from HTML, limits response size and time,
checks public DNS/IP targets and pins the checked address. Redirect targets
are checked again. PDFs and unsupported responses remain snippets, which
cannot pass the full-page evidence check. Successful page text is cached
in `data/search-tests/page-cache/`; no Atlas or Python process is started.

`--resume` reuses saved search results and cached pages. An unfinished run
can call JEV and analysis again, within the same per-attempt limits.
A completed run is returned from disk with no paid calls. A running attempt
has a `.running` lock file. If the process was killed, remove that file only
after checking that the old process has stopped.

Search uses today's date in Helsinki by default. `--as-of YYYY-MM-DD` changes
the analysis reference date only. Live search is not a historical replay:
search results and source text are retrieved now. Use the rule report's
`--as-of` for publication-date replay on normalized notices.

```powershell
npm start -- export-obsidian data/search-tests/search-RUN_ID/report.json --vault obsidian
```

The adapters follow the official
[Brave API](https://api-dashboard.search.brave.com/api-reference/web/search/get),
[SerpAPI](https://serpapi.com/search-api) and
[OpenRouter structured output](https://openrouter.ai/blog/tutorials/structured-output-llm/)
request formats. JEV uses the same OpenRouter Decisions endpoint as the
original local search script.

## Download and import the dataset

Accept the terms on the
[dataset page](https://huggingface.co/datasets/viran-ai/win-before-the-tender-drops).
Set `HF_TOKEN` in your process environment using your own read token.
Never put a token in code, command history, chat or Git.
The downloader reads the process environment; it does not read secret files.

```powershell
npm start -- download-dataset
npm start -- import-dataset --limit 500 --dry-run
npm start -- import-dataset --jsonl data/notices.jsonl
npm start -- report
npm start -- export data/real-report.json
```

The default download folder is `data/hf/win-before-the-tender-drops`.
Only `data/notices.parquet` is needed. Add `--documents` to download
`documents.parquet` too. The documents file is cached, but not parsed by
these rules. Downloads stream to a temporary file. Existing files are reused.
Network or access failures remove partial files. No token is printed.

An existing download from the Python workflow can be used directly:

```powershell
npm start -- import-dataset --dir ../data/hf/win-before-the-tender-drops --dry-run
```

`--dir` accepts a folder with `data/notices.parquet` or `notices.parquet`.
`--dry-run` converts and counts without opening the notice database.
`--jsonl FILE` saves normalized notices, including during a dry run.
The summary includes skipped rows and notice types. All records from one
source row are skipped if its data is invalid. The final import is atomic.

Mapping rules:

- An award becomes one notice per lot. Its procedure ID stays unchanged.
- Contract end uses `lots.contract_end`, or an explicit `contract_start`
  plus `contract_duration_days`. Award date is never used as contract start.
- A lot bid count needs a lot reference and one clear integer value.
- Lot value uses `lots.value`. A whole framework value is never assigned
  to each lot. Currency uses lot currency, then notice currency.
- An award with no lots needs one award record for its bid count.
  Its notice value may be a framework ceiling; the evidence says so.
- Direct-award markers make `prior_info_kind` equal to `direct_award`.
  Other dataset prior notices stay `unknown`. The dataset type alone is
  not evidence of a planned competition. A reviewed normalized import can
  set `planned_competition` with a supporting clause.
- Missing buyer IDs, dates or full CPV codes are counted as skips.
- Descriptions, contact fields and raw payloads are not copied.

The dataset license allows hackathon and research use only.
TED history in this set starts in December 2025. Document coverage is limited.
Source IDs may miss links across portals. Values may be ceilings or errors.

## Rules

Every match starts as `needs_review`. A signal with no match stays `unmatched`.
Lead days are tender publication day minus signal publication day.

1. `contract_end`, v1: an award has a future end date and evidence.
   A later competition must have the same country, exact buyer ID and an
   exact eight-digit CPV code. It must be a different source/procedure pair.
   The tender date must be from 365 days before end to 90 days after end,
   including both bounds.
2. `prior_information`, v1: a prior notice explicitly plans a competition.
   A later competition must share the source, procedure, country, buyer ID
   and an exact CPV. Unknown and direct-award notices do not fire this rule.
3. `weak_incumbent`, v1, a new test hypothesis: an award has exactly one bid,
   a known value at least `weak-min-value`, and the exact `weak-currency`.
   A later competition must share the country, buyer ID and exact CPV,
   use a different source/procedure pair, and appear within `weak-max-days`.
   A contract end date is not required for this rule.

The weak rule's initial settings are **100000 EUR and 1095 days**. They are
implementation defaults for testing, not an agreed team decision or proven
forecast. There is no currency conversion. Unknown values do not fire.
One bid does not prove poor supplier performance. Review framework values,
scope, lots and the connection between purchases before confirming a case.

```powershell
npm start -- report --weak-min-value 250000 --weak-currency EUR --weak-max-days 730
```

The rule and its parameters are saved in every case. Changing weak-rule
settings changes its case IDs, so an old review cannot confirm a new rule.
The two original rules keep the Python case ID algorithm.

## Replay and review

```powershell
npm start -- report --as-of 2026-03-01
npm start -- export data/replay.json --as-of 2026-03-01
npm start -- review CASE_ID confirmed --note "Both sources describe the same contract."
npm start -- review CASE_ID rejected --note "Different sites and purchase scope."
```

Replay removes later notices **before** matching and omits **all** reviews.
This is a publication-date replay, not proof that we discovered a signal then.
Review needs a matched case and a non-empty note. Decisions survive restarts.
Use the same weak-rule options for report and review. Add `--demo` for practice.
Review both original sources before confirming. Unknown dates stay unknown.
Same buyer and CPV alone do not prove a contract renewal.

Normalized JSON arrays and JSONL can be imported with `npm start -- import FILE`.
See `examples/demo.json` for the format. Real rows use `demo: false`.
Buyer IDs must be aligned before import. Import is atomic and repeatable.
Changed content for the same source, notice reference and demo flag is rejected.
A new source version needs a new notice reference.

## Check quotes and export search reports

```powershell
npm start -- check-quotes ../data/search-tests/search-RUN_ID/report.json --out data/checked.json
npm start -- export-obsidian data/checked.json --vault obsidian
npm start -- export-obsidian --search-dir ../data/search-tests --vault obsidian
```

The checker reads the cached source text. It makes no network or model calls.
A quote needs at least 20 characters and must occur in the source text after
whitespace normalization. A date quote must also occur. The claimed date must
be valid and no later than `--as-of`, or the report's own `as_of` date.
Only full pages with a supported signal type can become review candidates.
Snippets, invented quotes and unsupported dates stay `research_only`.

Text presence does not verify what a date means. A human must check that the
date is the publication date, and that the quote describes the claimed plan.
Search checks never invent a tender date or lead time. They reset confirmed
case counts to zero. Search leads stay separate from normalized rule cases.
The source URL comes from the cached material, never from a model claim.

Obsidian export accepts a rule report or a search report. Search reports are
checked again during export. Each run has linked `Signals`, `Sources` and
`Buyers` notes, an index and a JSON report for traceability. Different runs
use distinct note names. No Obsidian settings or existing user notes are edited.
Use a private research vault. Remove personal data from source text, titles
and notes before a demo or write-up. Input text is not automatically anonymized.

## Scope and checks

Included: Brave and SerpAPI search, native page retrieval and cache, optional
JEV screening, OpenRouter AI analysis with trace files, native dataset
download, Parquet mapping, normalized import, both
v1 rules, weak incumbent, replay, durable review, JSON/JSONL export, local
quote checks and Obsidian export.

Excluded: Atlas vendor, ZA and World Bank parsers, Atlas source queue,
automatic TED download, a web dashboard,
and automatic migration of the Python SQLite database.

`npm test` checks rule boundaries, wrong matches, replay, reviews across
restart, atomic import, nested Parquet input, quote failures, mocked gated
downloads, safe vault paths and CLI commands. It uses synthetic data.
Search tests cover both provider adapters, AI response validation, failed
JEV and analysis calls, cached resume, source URL checks and literal secret
file loading. Provider and model responses are mocked; no test spends API
quota. Real provider access, gated downloads and real dated cases need
separate verification. A public HTML page was also fetched without API keys
to check the native HTTP path. Run `npm run check` for TypeScript checks.

Demo line: "We show the source, the rule and the lead time. Each match needs review."
Russian: «Мы показываем источник, правило и опережение в днях. Каждую связь нужно проверить».
