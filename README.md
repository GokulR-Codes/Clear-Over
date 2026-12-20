# Clear Over

Clear Over helps cricket captains choose where and when to practise. It compares the estimated amount of PM2.5 a player would inhale at different grounds, start times and drill orders while keeping each drill's duration fixed.

The [venue catalogue](packages/contracts/src/india.ts) covers **161 venues** across India's **28 states and 8 union territories**. Forecast availability varies by location and date.

## Project structure

The browser and API share one TypeScript calculation engine. The browser recalculates as the captain edits the plan. The API runs the same calculation before saving it.

| Directory | Responsibility |
| --- | --- |
| [`apps/web`](apps/web) | React and Vite planner, ground comparisons, drill editor and team invites |
| [`packages/contracts`](packages/contracts) | Shared types, request schemas, venue catalogue and drill defaults |
| [`packages/core`](packages/core) | Exposure estimates, ground rankings and schedule optimisation |
| [`packages/forecast`](packages/forecast) | Bundled readings, CAMS forecasts via Open-Meteo and hourly data checks |
| [`services/api`](services/api) | Node.js endpoints for forecasts, alerts and saved plans |
| [`scripts/data`](scripts/data) | Data collection, preparation and reporting |
| [`src/ingest`](src/ingest) · [`src/qc`](src/qc) | Monitor data collection and quality checks |
| [`infra`](infra) | AWS CDK definitions for hosting, API, storage and scheduled refreshes |
| [`e2e`](e2e) | Playwright tests for planning, sharing and recovery |

## From practice plan to team invite

1. **Set the session.** Use the [drill editor](apps/web/src/components/ScheduleStudio) to arrange warm-up, running, batting and fielding in five-minute increments.
2. **Compare options.** Switch grounds to see both estimates on the [dashboard](apps/web/src/components/SafeGroundsDashboard). [Cleaner Hour](packages/core/src/safety.ts) checks other start times at the same ground. [Find better order](packages/core/src/optimize.ts) previews a new drill sequence and keeps the start time fixed by default.
3. **Share the plan.** Download a [PNG invite](apps/web/src/lib/shareCard.ts) with the ground, date, drill times and estimates, even if the API goes offline. Anyone with a [saved link](services/api/src/plans.ts) can view the plan and its original readings for 90 days.

## Inside the calculation

The [engine](packages/core/src/simulate.ts) estimates the PM2.5 concentration for each minute by interpolating between hourly readings. It multiplies that concentration by the volume of air a player breathes in that minute, using an [assumed breathing rate for each drill](packages/contracts/src/constants.ts). The sum gives the session total in micrograms (µg).

At **St. John's Grounds, Bengaluru**, moving a two-hour session from 18:00 to 17:00 IST lowered the estimate by **286.1 µg** in a replay of [Silk Board readings from 8 November 2026](packages/forecast/data/history.json).

| Drill | Minutes | 18:00 start | 17:00 start |
| --- | ---: | ---: | ---: |
| Warm-up | 15 | 16.6 µg | 13.3 µg |
| Running | 30 | 137.7 µg | 91.4 µg |
| Batting | 45 | 176.0 µg | 89.4 µg |
| Fielding | 30 | 259.0 µg | 109.1 µg |
| **Total** | **120** | **589.3 µg** | **303.2 µg** |

Fielding accounted for more than half the difference. In the later session, those 30 minutes coincided with the steepest rise in PM2.5.

The monitor was 1.3 km from the ground. Conditions at the pitch and individual breathing rates can differ. These estimates cannot establish whether practice is safe.

## Run locally

Use Node.js 24 and npm from the repository root.

```sh
npm ci
npm run dev
```

Open [the planner](http://127.0.0.1:5173). Vite forwards API requests to port `8787`. The bundled data requires no API key. Current forecasts need a network connection.

Run `npm run typecheck`, `npm run build` and `npm test` to check all workspaces. The [GitHub Actions workflow](.github/workflows/clear-over.yml) also runs smoke tests and browser tests in Chromium.
