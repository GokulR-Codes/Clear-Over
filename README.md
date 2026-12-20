# Clear Over · Clean Air Window

Clear Over compares estimated PM2.5 inhalation across Indian cricket grounds, practice times and drill orders while keeping training minutes fixed.

The [India monitor comparison](docs/INDIA.md) adds uncertainty intervals and a 24-hour threshold curve to forecast dates. The planner can use available bundled data without a key. See the [held-out results](docs/EVIDENCE.md) before interpreting ground comparisons. The model abstained on every tested pair.

At the Silk Board monitor on 8 November 2026, hourly PM2.5 rose from 50.25 µg/m³ at 18:00 to 225.5 µg/m³ at 20:00 IST. For the default two-hour plan at St. John's Grounds, using only the starting concentration gives **260.0 µg**. Following the hourly curve gives **589.3 µg**. The station is 1.313 km away. The cause of the rise is unknown.

## Run locally

Use Node.js 24 and npm from the repository root.

```sh
npm ci
npm run dev
```

Open [the planner](http://127.0.0.1:5173). The browser and API run on ports 5173 and 8787. No accounts, API keys or Python installation are needed to use the bundled data. For separate terminals use `npm run dev:api` and `npm run dev:web`.

- Pick a city, date and ground. Dates start today in IST when data is available. The local API refreshes the Bengaluru data at startup and every 30 minutes. For local testing with bundled data, set the PowerShell environment variable `$env:REFRESH_FORECAST` to `off` before starting the API.
- Pick a start time and set the drill minutes and order. **Cleaner Hour** compares starts at the selected ground while preserving the lineup.
- Save a link or download a PNG. The link stores the original readings and works for 90 days on the same API. Anyone with the link can read it. A localhost link is local to the running installation.

## Using the planner

The first visit opens with a silent cricket animation. Press Escape to skip it, or replay it from Help. Reduced motion uses a still. The practice slider advances in five-minute steps and stops at midnight minus the current duration. The lineup supports drag handles, Alt + Up/Down, and move buttons. **Find better order** previews a change that you can apply or undo.

The ground chart compares all venues with the same time and drills. After a switch, the chart marks the previous and current grounds and the summary shows both estimates. Changing the date, time, or drills starts a fresh comparison. The drill chart explains what drives the result. **How we calculated it, and what we tested** gives the source and held-out results.

Local plans stay in the tab session where storage is available. Opening a shared URL uses the original readings. Editing it switches to a local copy using the current catalogue. Downloading a 1200×630 ticket also works while the API is offline.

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

Run smoke with both servers running and REFRESH_FORECAST=off. Install browser engines with `npx playwright install chromium firefox webkit` and run `npm run test:browser`. See the [browser guide](apps/web/README.md) and [asset credits](docs/CLEAR_OVER_ASSETS.md). It creates a local test plan. For a deployed site use `npm run smoke -- https://your-distribution.example`. `npm run clean` removes build outputs only.

| Path | Purpose |
| --- | --- |
| [apps/web](apps/web) | React planner, time and drill controls, and practice tickets |
| [GroundDecisionBrief](apps/web/src/components/GroundDecisionBrief) | Decision narrative, all-ground and drill charts, and evidence sources |
| [packages/contracts](packages/contracts) | Request schemas and shared domain types |
| [packages/core](packages/core) | Exposure, comparison, optimization, brief and alerts |
| [packages/forecast](packages/forecast) | Validated snapshots, Open-Meteo client and LightGBM inference |
| [services/api](services/api) | HTTP API, shared plan storage and refresh |
| [scripts/data](scripts/data) and [ml](ml) | Reproducible acquisition, screening, training and evaluation |
| [infra](infra) | AWS CDK application |
| [e2e](e2e) | Playwright coverage for planner, evidence, and sharing flows |
| [docs/results](docs/results) | Reproducible monitor validation outputs |

Read [architecture](docs/ARCHITECTURE.md), [data sources](docs/DATA_SOURCES.md), [refresh steps](docs/DATA_PLAN.md), [QA](docs/QA_CHECKLIST.md) and [AWS deployment](docs/DEPLOYMENT.md). See [attribution and publication limits](docs/LICENSES_AND_ATTRIBUTION.md) before public redistribution. The Git repository is prepared for local use. No public hosting or open-source grant is implied.
