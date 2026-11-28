# POTUZHNI

## Early signal CLI

[TS-script_buscar](TS-script_buscar/README.md) finds early purchase signals.
It is a separate npm package, connected to the backend and web app.
Node.js 24 or newer is required.

From the repository root:

```powershell
Set-Location TS-script_buscar
npm ci
npm run check
npm test
npm start -- demo
```

The demo is offline and uses synthetic data. It makes no paid calls.
Live search needs API keys in a local `.env` file. Copy the names from
`TS-script_buscar/.env.example`. Never commit keys or private research data.
The CLI loads its own `.env` first, then the repository root's `.env`.
Existing process values win.

The CLI was copied from the local `C:\Hacaton\TS-script_buscar` project.
Its README describes the earlier Python code. Disclose this pre-existing
work in the team submission.

The original web app setup notes follow.

## Run the app with early signals

Use Node.js 24+ and the pnpm version in `package.json`.
From this repository root:

```powershell
npx --yes pnpm@12.21.0 install --frozen-lockfile
npm run setup:signals
npx --yes pnpm@12.21.0 dev
```

Open http://localhost:4200/#signals and click **Run offline demo**.
This checks the browser, API and real CLI without API keys or paid calls.
The **Tender map** tab still uses the local dataset described in
`packages/backend/src/db/README.md`. The signals demo needs no dataset.

For live search, copy `TS-script_buscar/.env.example` to
`TS-script_buscar/.env` and add your own keys locally. Do not put server
keys in frontend settings. Enter up to three queries, select a provider,
check **Use API quota for this search**, then click **Start live search**.
No search starts when the page loads. Live calls need separate verification.

**Read saved rules** reads the CLI's real notice database. Import notices
with the CLI first; it does not automatically use the map's DuckDB dataset.
Search results are research leads, with exact quote checks and human review.
They do not invent tender dates or lead times. Demo cases are synthetic.

The API accepts `POST /api/signals/runs` with `{"mode":"demo"}`,
`{"mode":"rules"}`, or `{"mode":"search","engine":"auto",
"queries":["Finland new school"],"allowPaid":true}`.
`GET /api/signals/runs` lists recent runs; `GET /api/signals/runs/:id`
returns status and evidence. One run is active at a time. Runs have a
10-minute limit. A server restart marks interrupted jobs as failed.
Check that the old CLI process has stopped before starting a new run.

Job results are in ignored `data/signals/`. Source caches and full model
traces stay in ignored `TS-script_buscar/data/search-tests/`. The API sends
evidence fields, not full cached pages or raw model traces. Keep the whole
repository and install both sets of dependencies when running a built API;
the backend's `dist` folder alone does not include the CLI.

```powershell
npx --yes pnpm@12.21.0 nx test backend
npx --yes pnpm@12.21.0 nx run-many -t build typecheck -p backend frontend
```

Demo line: "We start a search here. Each result shows its source and rule."
Russian: «Мы запускаем поиск здесь. Каждый результат показывает источник и правило».
# New Nx Repository

<a alt="Nx logo" href="https://nx.dev" target="_blank" rel="noreferrer"><img src="https://raw.githubusercontent.com/nrwl/nx/master/images/nx-logo.png" width="45"></a>

✨ Your new, shiny [Nx workspace](https://nx.dev) is ready ✨.

[Learn more about this workspace setup and its capabilities](https://nx.dev/docs/technologies/typescript/introduction?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects) or run `npx nx graph` to visually explore what was created. Now, let's get you up to speed!

🚀 If you haven't connected to Nx Cloud yet, [complete your setup here](https://cloud.nx.app/get-started). Get faster builds with remote caching, distributed task execution, and self-healing CI. [See how your workspace can benefit](#nx-cloud).

## Generate a library

```sh
npx nx g @nx/js:lib packages/pkg1 --publishable --importPath=@my-org/pkg1
```

## Run tasks

To build the library use:

```sh
npx nx run pkg1:build
```

To run any task with Nx use:

```sh
npx nx run <project-name>:<target>
```

These targets are either [inferred automatically](https://nx.dev/docs/concepts/inferred-tasks?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects) or defined in the `project.json` or `package.json` files.

[More about running tasks in the docs &raquo;](https://nx.dev/docs/features/run-tasks?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects)

## Versioning and releasing

To version and release the library use

```
npx nx release
```

Pass `--dry-run` to see what would happen without actually releasing the library.

[Learn more about Nx release &raquo;](https://nx.dev/docs/features/manage-releases?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects)

## Keep TypeScript project references up to date

Nx automatically updates TypeScript [project references](https://www.typescriptlang.org/docs/handbook/project-references.html) in `tsconfig.json` files to ensure they remain accurate based on your project dependencies (`import` or `require` statements). This sync is automatically done when running tasks such as `build` or `typecheck`, which require updated references to function correctly.

To manually trigger the process to sync the project graph dependencies information to the TypeScript project references, run the following command:

```sh
npx nx sync
```

You can enforce that the TypeScript project references are always in the correct state when running in CI by adding a step to your CI job configuration that runs the following command:

```sh
npx nx sync:check
```

[Learn more about nx sync](https://nx.dev/reference/nx-commands#sync)

## Nx Cloud

Nx Cloud ensures a [fast and scalable CI](https://nx.dev/nx-cloud?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects) pipeline. It includes features such as:

- [Remote caching](https://nx.dev/docs/features/ci-features/remote-cache?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects)
- [Task distribution across multiple machines](https://nx.dev/docs/features/ci-features/distribute-task-execution?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects)
- [Automated e2e test splitting](https://nx.dev/docs/features/ci-features/split-e2e-tasks?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects)
- [Task flakiness detection and rerunning](https://nx.dev/docs/features/ci-features/flaky-tasks?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects)

### Set up CI (non-Github Actions CI)

**Note:** This is only required if your CI provider is not GitHub Actions.

Use the following command to configure a CI workflow for your workspace:

```sh
npx nx g ci-workflow
```

[Learn more about Nx on CI](https://nx.dev/docs/features/ci-features?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects)

## Install Nx Console

Nx Console is an editor extension that enriches your developer experience. It lets you run tasks, generate code, and improves code autocompletion in your IDE. It is available for VSCode and IntelliJ.

[Install Nx Console &raquo;](https://nx.dev/docs/getting-started/editor-setup?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects)

## 🔗 Learn More

- [Nx Documentation](https://nx.dev/docs)
- [Crafting Your Workspace Tutorial](https://nx.dev/docs/getting-started/tutorials/crafting-your-workspace)
- [Module Boundaries](https://nx.dev/docs/features/enforce-module-boundaries)
- [Releasing Packages](https://nx.dev/docs/features/manage-releases)
- [Nx Plugins](https://nx.dev/docs/concepts/nx-plugins)
- [Nx Cloud](https://nx.dev/nx-cloud)

## 💬 Community

Join the Nx community:

- [Discord](https://go.nx.dev/community)
- [X (Twitter)](https://twitter.com/nxdevtools)
- [LinkedIn](https://www.linkedin.com/company/nrwl)
- [YouTube](https://www.youtube.com/@nxdevtools)
- [Blog](https://nx.dev/blog)
