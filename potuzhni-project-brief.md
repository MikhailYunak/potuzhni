# POTUZHNI project brief and implementation plan

**Prompt Strategy Hackathon 05 · Viran challenge · Team Potuzhni**  
**Submission deadline: Sunday 29 November 2026, 15:00 Helsinki time. Team target: 14:30.**

POTUZHNI helps a supplier identify a public purchase before the buyer publishes the call. The hackathon entry should show one reliable chain from a dated public signal to a forecast and then to the official tender. The submission is the hub write-up. Viran judges the originality of the signal or discovery method, the quality of the dated proof, and how easily someone can reproduce the reasoning. The UI supports the demo. A short, practical supplier action adds value to the write-up.

## 1. What we are building

The user chooses **A or B** per run. Either route can produce its own report, including when there are no matches. Use Finland and one confirmed product/CPV mapping for the first live case. Keep Sweden, Germany, and CPV prefixes `331`, `336`, and `339` as expansion scope. If Getinge is the demo supplier, confirm which products it actually sells before assigning CPVs. A sector label alone is insufficient.

| Route | How it finds X |
| --- | --- |
| **A · Patterns in procurement history** | Give the Hypothesis Generator dated DuckDB records to propose opportunities from recurring purchases or budgets, contract and framework expiries, incumbent and award patterns, and genuine plans or consultations. Ground each candidate in named notice/lot records. A one-bid result or repeated winner is a competition signal and does not establish incumbent weakness. |
| **B · New demand from supplier products** | Give the same generator the catalog, CPVs and geography. It proposes a distinct public event → purchase mechanism, likely buyer, accessible sources and a way to disprove it. Call the existing search tool only for ideas that fit the product, are specific and publicly testable, differ materially from prior searches and fit the budget. Save the decision even for skipped ideas. |

For B, the current tool already searches Brave or SerpAPI, uses JEV to rank pages, reads selected pages, and extracts dates, quotes, facts and checks of the hypothesis. **First integration is an operator handoff.** Save the prompt and hypothesis ID, run the existing tool, then import the completed Obsidian export against that hypothesis and record its tool run ID. JEV relevance is a page ranking. It does not establish that a forecast succeeded.

```text
Choose A or B → Hypothesis Generator (Генератор гіпотез)
  A → historical notice/lot evidence from DuckDB
  B → search-worthiness checks → existing Brave/SerpAPI + JEV tool
      → completed Obsidian export → import with hypothesis and run IDs
           ↓
  Evidence Reviewer (Агент перевірки доказів) + code checks X
           ↓ supported
  Date rule or calibrated lags → Forecast Agent (Агент прогнозування) if needed
           ↓
  Persist and freeze Y′ → reveal held-out Y → verify scope, buyer and dates
           ↓
  Casebook and JSON report with verdict, evidence, and coverage
```

Use a deterministic workflow in the existing TypeScript backend. The three agents propose hypotheses, review evidence and estimate timing when necessary. Code owns stage transitions, validation, time cutoffs, budgets and verdicts. The earlier debate gates and separate scout/collector agents are superseded by v3. The search tool covers discovery and extraction. The independent reviewer handles proof.

## 2. Evidence, dates and verdicts

| Record | Rule |
| --- | --- |
| **X · signal** | **x** is the earliest verifiable publication date of the version containing the evidence. Save exact quote or structured public fact, locator, URL/notice ID, buyer/scope and publication date. Save retrieval time separately. A project milestone, search snippet or later page edit does not establish when the cited evidence became public. |
| **Y′ · frozen forecast** | **a** is the actual issue date or simulated `asOf`. Freeze a concrete buyer, purchase scope, CPV, site/lot if relevant, evidence IDs, date method and inclusive publication window **[L, U]** with **x ≤ a < L ≤ U**. Calibration and evidence must have been public and usable by **a**. |
| **Y · actual tender** | **y** is the public date of the first matching genuine call for competition. Check buyer or documented buying authority and actual package scope. Deduplicate across portals. Awards, direct-award announcements, corrections and reposts cannot stand in for the first call. |
| **C · evaluation cutoff** | Check official outcomes through the declared evaluation cutoff and record actual source coverage per case. A lack of results with incomplete coverage or an open window remains unresolved. A source failure cannot produce a miss. |

The **Evidence Reviewer** gets the original passage or fields, extraction and hypothesis in a separate model call. The reviewer supplies a reason and evidence IDs with `supported`, `contradicted`, or `needs_review`. Code independently checks that IDs exist, exact quotes can be located after whitespace normalization, and public dates satisfy the cutoff. This pass does not see held-out Y. Archive all decisions. A human review can resolve an ambiguity with dated support and an appended reason.

The date engine starts with a predeclared rule or a distribution fitted from earlier completed cases. Define the historical offset as tender publication date minus the anchor date. It can be negative when the anchor is a contract end. Store the dated anchor, offset, sample size, calibration cutoff and rule version. When the sample supports it, add the median offset to the anchor for the point estimate and add the P25–P75 offsets for the window. Use the **Forecast Agent** in one bounded batch only if the history is thin and the sources provide a defensible timing anchor. Save its assumptions and label its window heuristic. Abstain when timing cannot be justified. One research run can therefore return evidence without any Y′.

Persist Y′ before any query of held-out outcome data. Check the earliest matching call, including a prior call that may disqualify an apparent hit. Review ambiguous buyer/project links using official records in a separate pass. Once frozen, the forecast stays fixed.

| Verdict | Meaning |
| --- | --- |
| `hit` | First qualifying call matches buyer and purchase scope and **L ≤ y ≤ U**. |
| `timing_miss` | Same buyer and scope, with a qualifying call after **a** but outside the window. Record whether it was early or late. |
| `already_open` | The matching call was already public by **a**. This is a failed advance alert. |
| `no_match` | No qualifying call observed after checking complete coverage through **U**. |
| `unresolved` | Window still open, coverage incomplete, or a material match ambiguity remains. |

Report **y − x** and **y − a** as calendar days. For run-level precision use hits divided by forecast cases with complete outcome coverage through **U**. Show denominator, outcome counts, open windows and unknown coverage. Keep calibrated and heuristic windows identifiable. Report recall only with an independently defined outcome set. A tender found first can motivate an angle and provide a labelled retrospective illustration. Use a cohort and window chosen before revealing outcomes for an evaluation claim. Disclose if the historic replay used today's search index. For a live forecast whose window remains open, report it as pending evidence of performance.

## 3. Repo, interfaces and shared contract

**Baseline inspected at `590ac9b`.** The repo already has `dataset-reader.ts` and DuckDB views, a TED client and typed tools, OpenRouter model/budget/JEV helpers, dataset/map APIs, and a MapLibre map with an existing sidebar. The generator, reviewer, forecast workflow, Obsidian adapter and run interfaces still need building. The downloadable search example is an output fixture. It is not a callable search implementation in this checkout.

Use the current Nx monorepo. The only extra workspace package is `packages/contracts` (`@org/contracts`) for the shared contract (see below). Implement core code in `packages/backend` and extend the existing `packages/frontend`. Reuse the checked-in backend config and `packages/backend/.env.example`. Keep the existing environment key names for this delivery. For the demo, set `VIRAN_STATE_DIR=data/potuzhni` locally so run artifacts go to `data/potuzhni/runs/<id>/`. The Parquet path uses `POTUZHNI_PARQUET_DIR` if overridden. Person 3 confirms the configured role models are usable before a paid run. Use the checked-in limits as caps: up to 5 hypotheses, 30 searches, 80 fetches, $0.50 per run and $30 total. Respect the search tool limits in the manual handoff and reconcile counts from its export when supplied. Report external cost as unknown when the export does not provide it.

**Owner 1 lands the shared schemas and a redacted synthetic report fixture first.** The types below are the minimum useful fields. Their Zod schemas live in `packages/contracts/src/lib/runs.ts`, and the TypeScript types are inferred from them (`z.infer`), so backend and frontend cannot drift. Both import from `@org/contracts`. The backend validates `RunInput` on `POST /api/runs` and every report and event it writes. The frontend validates the report and the SSE events it receives. The map API response types are in `packages/contracts/src/lib/map.ts`. Owners consuming them can start against the shared fixture immediately.

**How the package is wired.** `@org/contracts` holds only schemas and types, and its one dependency is `zod`. Its `exports` point the `@org/source` condition at `src/index.ts`, so the apps read the source and need no build while developing. The frontend gets this through `resolve.conditions` in `vite.config.mts`. Every backend `tsx` command passes `--conditions=@org/source`, and any new backend target (the CLI, for example) must pass it too. Without it, `tsx` resolves `dist/` and fails. After changing a package's dependencies, run `pnpm nx sync` to update the TypeScript project references.

| Payload | Minimum fields |
| --- | --- |
| `RunInput` | `route` (`A` or `B`), supplier/catalog, `cpvPrefixes[]`, `countries[]`, `asOf`, `evaluationThrough`. For a first run, allow one country and CPV. |
| `Hypothesis` | Stable ID, route, buyer or buyer type, package/CPV, mechanism, expected source, what would disprove it, search decision/reason, prompt and external run ID where applicable. |
| `Evidence` and `Review` | Stable IDs and hypothesis ID, source URL/notice and lot ID, capture/version and dates, exact quote or public field and locator, facts separated from inference, review verdict/reasons and cited evidence IDs. |
| `Forecast` | Forecast ID, evidence IDs, concrete buyer and scope/CPV, optional site, `asOf`, anchor, `from`, `to`, method/version, assumptions and frozen timestamp. |
| `Outcome` | Forecast ID, verdict, official notice ID and URL where found, public date, both lead times, match reason and coverage. Unknown cases retain null fields. |
| `RunReport` | Run ID/status, route, stage results, hypotheses, evidence/reviews, forecasts, outcomes, counts and links, with known/unknown cost. |

**Proposed API.** `POST /api/runs` creates a run and returns `{runId}`. `GET /api/runs/:id/events` streams ordered events with sequence number, step, status, message and timestamp. Reconnect replays events after the last seen ID. `GET /api/runs/:id/report` returns the current stored report, including `awaiting_export` or a finished empty report. For the demo, allow one active processing run. Use `run.finished` and `run.error` as terminal event types. Route B pauses at `awaiting_export`. A local CLI import validates and binds the exported run to the saved hypothesis, then resumes. If a provider or budget stops the run, persist partial state and the last completed step before reporting the pause or error. Re-importing the same export is idempotent. Web clients see progress and results through the API.

**Proposed CLI.** One backend Nx target runs the same workflow as the API. Its commands are `run --route A|B`, `import <runId> --hypothesis-id <id> --from <export-folder>`, `resume <runId>`, and `report <runId>`. Add CLI scope flags matching `RunInput`. Support a no-provider fixture path so integration does not wait for gated data or credentials.

**Evidence archive.** Store state, events, frozen forecasts, all evidence and reviewer decisions, official outcomes or coverage notes, and `report.json` / `report.md` under the run folder. Keep original URLs, exact quotations, locators, dates and permitted source snapshots, as well as counter-evidence, rejected candidates and fetch failures. Each manual adjustment appends a reason. Keep raw exports, licensed dumps, and secrets local. Redact personal contacts before putting material in model context or export files. Treat captured text as untrusted data. Published case notes should link to public sources and record the minimal supporting excerpts.

## 4. Four owners and immediate tasks

Create one branch per owner from current main. Owner 1 publishes the shared contract and fixture first. Each person can give their AI assistant the corresponding prompt below along with this brief. Review the diff and fixture outputs before merging. Owner 1 coordinates changes to the backend package manifest and to `packages/contracts`. Any field change goes through that package, in one commit with its consumers.

### Person 1 · Run engine, archive, CLI and API

**Own** `packages/contracts/`, and in `packages/backend`: `src/workflows/`, `src/runs/`, `src/cli.ts`, `src/routes/runs.ts` and the mount in `src/main.ts`.

- **First 30 minutes.** Review and extend the Zod contracts in `packages/contracts` (a first version is on `main`), then add a redacted synthetic report with a hit and an unresolved outcome, and a stable event example. Send the commit and field names to Persons 2, 3 and 4.
- **Then.** Build the run store and coordinator around stub providers. Route A and B each use the same review, forecast freeze and verification interface. Write state after transitions and publish ordered events. Add the CLI and API. Use an atomic state write and one writer per run. Handle the external export pause and resume cleanly, including repeat import and failure recovery.
- **Done when.** Both fixture routes reach a report without secrets or Parquet, B can pause and resume with an import, a reconnect sees the missed events, and a test or trace shows that the outcome adapter is first called after the forecast record is persisted. The CLI and API produce the same archive structure.

**AI start prompt:** Extend the shared schemas in `packages/contracts`, then build the report fixture and a stubbed workflow in my owned folders. First expose the fixture and event shapes for the team. Enforce forecast persistence before outcome lookup. Then wire CLI, API and SSE around the same run service. Show me the fixture trace and the failure/resume path.

### Person 2 · Historical route data, date rules and tender verification

**Own** `packages/backend/src/db/`, new `src/rules/` and `src/verifier/`, and changes to `src/clients/ted/` if a narrow lookup helper is needed.

- **First 30 minutes.** Start dataset access and inspect the current reader. Build a small synthetic fixture with an expiry, a recurring purchase or planning notice, a valid Y and at least one misleading notice. In parallel, begin checking one real public case from an early official notice or decision.
- **Then.** Add bounded, date-filtered reads for historical patterns and return dated citations to Person 3's generator. Start with expiry and one non-expiry pattern, then extend to incumbent and other history patterns. Implement date-rule/calibration code with a versioned timing anchor and sample counts. Add the common verifier using DuckDB/TED and explicit national-source coverage. Inspect earlier genuine competitions, duplicates and lot scope. Return coverage gaps and cited reason codes. Never infer incumbent weakness from one bid or repeat wins.
- **Done when.** A fixture catches future disclosure, an already-open call, an unrelated buyer/package, a timing miss, and uncertain coverage. Hand Person 1 callable adapters and Person 4 a real case sheet or a documented unresolved case. If the dataset is delayed, keep working from the fixture and publicly accessible official records.

**AI start prompt:** Extend the existing dataset reader with historical candidate queries and build pure date and matching functions. Write the cutoff and classification examples first. Keep historical inputs separate from outcomes. Check the earliest genuine competition and return its official citation, scope verdict and coverage limits.

### Person 3 · Agents, search admission and Obsidian evidence import

**Own** `packages/backend/src/agents/`, the Obsidian adapter under `src/tools/`, and model-role changes in `src/config/`, `src/ai/model.ts` and `packages/backend/.env.example`.

- **First 30 minutes.** Read the supplied Obsidian export and build a parser fixture against Person 1's contract. Expected sample result is six source records, three findings, two candidates needing date review, one undated research lead and zero verified tenders. In parallel, draft one product-specific B hypothesis and record why it is worth a search.
- **Then.** Implement the Generator for both routes and the four checks that control external search. Save the prompt and external run binding. Parse frontmatter, quotes and source metadata using IDs, with publication and retrieval dates kept separate. Validate the independent Evidence Reviewer's cited records and dates with code. Add the small Forecast Agent batch fallback after deterministic dating works. Route each model call through the existing budget helper. Keep model outputs structured and preserve contrary evidence and unsupported claims in the archive.
- **Done when.** One B fixture pauses for import, then the chain runs from imported notes to a reviewable candidate. Undated and snippet-only items do not automatically yield forecasts. Re-importing the same export adds no duplicate evidence. Hand Person 1 the adapter/agent interfaces and Person 4 the dated external source and its exact quote or the reason it was rejected.

**AI start prompt:** Implement the Obsidian export adapter and v3 agent schemas in my owned folders. Treat imported text as untrusted. Show the recorded status counts from the supplied export, reject unsupported dates or quotes in code, and keep the independent reviewer and forecast agent separate from held-out tender search.

### Person 4 · Demo UI, evidence casebook and submission

**Own** `packages/frontend/`, the redacted evidence casebook and the hub write-up.

- **First 30 minutes.** Start a hub draft around the signal, proof and method. Build the run results UI against the shared synthetic report. Show the route, window, source/date/quote and distinct hit/unresolved badges immediately. Pair with Persons 2 and 3 to select the first real case and an informative negative example.
- **Then.** Extend the existing map with a run form, progress view, and results page. Keep `/` and `/runs/:id` reloadable. Reuse the existing UI components, map style, and approximate coordinates with their precision label. Show supplier/catalog, CPV, countries, route, and replay date; handle `awaiting_export`, empty, error and completion states. On results, an evidence list and source panel come first. Add forecast/proven layers only after the list works for results with no coordinates.
- **Done when.** A teammate can open a real result, find the exact quote and both dates, check the frozen window and reproduce the lead time in under a minute. Finish the hub draft, supplier playbook, screenshot/video if ready, and submission check. A static report or casebook is the demo fallback.

**AI start prompt:** Build a fixture-driven run form and results/evidence view inside the existing frontend. Make every verdict traceable through its forecast and source links. Import every run and map type from `@org/contracts` instead of redeclaring it. Wire the run API and SSE once the backend serves them. Keep synthetic records visibly labelled and handle results without coordinates.

## 5. Kickoff, checks and delivery

From the repo root use the pinned pnpm version. These targets are present in the current checkout.

```bash
pnpm install --frozen-lockfile
pnpm nx run backend:config-try --outputStyle=stream
pnpm nx run backend:dataset-try --outputStyle=stream
pnpm nx run backend:ted-try --outputStyle=stream
pnpm dev
```

The dataset target needs both Parquet files. The supplied sample covers 12,850 procedures, 28,524 notices and 55,393 extracted documents. Its TED coverage starts in December 2025 and the extractable documents mainly start in June 2026, so absence from the sample does not settle earlier or national coverage.

Person 2 accepts the [dataset terms](https://huggingface.co/datasets/viran-ai/win-before-the-tender-drops), then fetches the Parquet files from the repo root or points the repo at an authorized copy.

```bash
hf auth login
hf download viran-ai/win-before-the-tender-drops --repo-type dataset --include "data/*" --local-dir .
```

The TED target needs network access. The inspection checkout was missing the two Parquet files and local DuckDB/MapLibre installs. Treat dependency installation and data checks as kickoff steps, and use synthetic or public cited fixtures until they pass. On each branch use the relevant Nx build and focused fixture checks. Owner 1 owns the test target or fixture runner and any package manifest changes needed for it.

| Checkpoint | Required handoff |
| --- | --- |
| **First 30 minutes** | Person 1 publishes contract and fixture. Person 2 opens data/verification work. Person 3 parses the export and screens one B hypothesis. Person 4 starts the evidence view and write-up. |
| **Within 2 hours** | Stubbed A and B reach reports. Reviewer distinguishes supported, rejected and unresolved evidence. UI can show a synthetic run with its sources. Research owners have a dated public candidate or a documented blocker. |
| **Within 5 hours** | Integrate an A run with the historical reader and a B run with an import. Verify at least one genuine public X → frozen Y′ → actual Y chain if available. Keep a timing miss, already-open call or coverage gap visible. |
| **Sunday 10:00 Helsinki** | Review the real cases and source links. Decide which case is reproducible, which angle is exploratory and whether the static demo is needed. |
| **Sunday 13:00 Helsinki** | Code freeze. Run final checks, record the demo if ready, and lock claims to checked evidence. |
| **Sunday 14:30 Helsinki** | Person 4 targets submission on the hub before the 15:00 deadline. Teammates check citations, formulas and reproducibility. |

**Submission proof checklist.** Show the original dated source and exact evidence, what the supplier could infer, how Y′ was issued, the first official call Y, and the lead days. Include one reason a plausible candidate failed. Explain how to tune the rule by changing the evidence threshold or window width and report the trade-off only when measured. State if a case was manually found, researched backwards, heuristic or unresolved. Disclose any pre-existing rules/Atlas work actually used. Never use a synthetic fixture or unsupported tender match as real proof.

**If time runs short.** Keep the two routes runnable from fixtures. For the judged entry, put the best manually checked public case and its reproducible method first. Map polish, new geocoding, a direct search API integration, multiple countries and additional model stages can wait until the evidence chain is solid.

[Workflow v3](viran-workflow-v3.md) · [Workflow diagram](viran-workflow-v3-uk.png) · [Input project brief](../potuzhni-brief-en.md)
