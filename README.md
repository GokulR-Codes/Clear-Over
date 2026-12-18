# Clean Air Window

Clear Over compares estimated PM2.5 inhalation across Bengaluru cricket practice times and drill orders while keeping training minutes fixed.

At the Silk Board monitor on 8 November 2026, hourly PM2.5 rose from 50.25 µg/m³ at 18:00 to 225.5 µg/m³ at 20:00 IST. For the default two-hour plan at St. John's Grounds, using only the starting concentration gives **260.0 µg**. Following the hourly curve gives **589.3 µg**. The station is 1.313 km away. The cause of the rise is unknown.

## Run locally

Use Node.js 24 and npm from the repository root.

```sh
npm ci
npm run dev
```

Open [the planner](http://127.0.0.1:5173). The browser and API run on ports 5173 and 8787. No accounts, API keys or Python installation are needed to use the bundled data. For separate terminals use `npm run dev:api` and `npm run dev:web`.

- Start with the latest shared complete recorded day, 21 November 2026. Change the ground, start time, minutes or drill order. Use **Replay a recorded rise** to reproduce the example above with the default training load.
- Select a forecast date for CAMS Global. The local API refreshes the current and next two dates at startup and every 30 minutes. The browser only contacts your API. For an offline recording set `$env:REFRESH_FORECAST='off'` in PowerShell before starting the API.
- Compare two plans on the same date or optimize the schedule. The captain's brief follows the selected calculation mode. The comparison, timeline and optimizer use hourly estimates.
- Save a link or download a PNG. The link stores the original readings and works for 90 days on the same API. Anyone with the link can read it. A localhost link is local to the running installation.

## What the numbers mean

The app contains 38 dates with complete hourly observations for all three selected monitors. CAMS supplies regional model output for planning. A separately trained LightGBM model runs in the browser and API for historical checks on 17 and 21 November. It had lower average error than persistence but missed some large peaks. See [model evaluation](ml/README.md).

The exposure calculation uses illustrative breathing rates. A station reading or regional grid value may differ from conditions at a pitch. A lower estimate does not establish that exercise is safe. The app offers no medical clearance.

## Verify and maintain

```sh
npm run typecheck
npm run build
npm test
npm run smoke
```

Run smoke with both servers running. It creates a local test plan. For a deployed site use `npm run smoke -- https://your-distribution.example`. `npm run clean` removes build outputs only.

| Path | Purpose |
| --- | --- |
| [apps/web](apps/web) | React dashboard and local calculations |
| [packages/contracts](packages/contracts) | Request schemas and shared domain types |
| [packages/core](packages/core) | Exposure, comparison, optimization, brief and alerts |
| [packages/forecast](packages/forecast) | Validated snapshots, Open-Meteo client and LightGBM inference |
| [services/api](services/api) | HTTP API, shared plan storage and refresh |
| [scripts/data](scripts/data) and [ml](ml) | Reproducible acquisition, screening, training and evaluation |
| [infra](infra) | AWS CDK application |

Read [architecture](docs/ARCHITECTURE.md), [data sources](docs/DATA_SOURCES.md), [refresh steps](docs/DATA_PLAN.md), [QA](docs/QA_CHECKLIST.md) and [AWS deployment](docs/DEPLOYMENT.md). See [attribution and publication limits](docs/LICENSES_AND_ATTRIBUTION.md) before public redistribution. The Git repository is prepared for local use. No public hosting or open-source grant is implied.
