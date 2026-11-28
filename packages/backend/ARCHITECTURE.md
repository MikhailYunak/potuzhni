# POTUZHNI backend

Express serves the existing dataset and map APIs. The v3 agent workflow runs from the backend CLI. See [run instructions and search handoff](src/agents/README.md).

- **Generator** uses dated DuckDB history for Route A or supplier products to produce search prompts for Route B.
- **Evidence Reviewer** independently checks captured sources.
- **Forecast Agent** estimates a window only when prior calibration is unavailable and the reviewed evidence supplies a timing anchor.

Route B hands prompts to the separate search tool and accepts its normalized export. The backend archives evidence and freezes forecasts before tender outcomes are loaded. Its agents receive no outcome data during discovery, review or forecasting.

Model settings and budgets are in [the backend environment template](.env.example). The existing DuckDB and TED readers remain available to the backend. Run `pnpm nx run backend:config-try` to inspect the current settings without exposing credentials.
