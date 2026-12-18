# Architecture

```mermaid
flowchart LR
  User[React planner] --> CF[CloudFront]
  CF -->|SPA| S3[Private S3]
  CF -->|/api/*| Gateway[HTTP API]
  Gateway --> API[Node.js Lambda]
  API --> DB[(DynamoDB)]
  Timer[EventBridge 30 min] --> Refresh[Refresh Lambda]
  Refresh --> OpenMeteo[Open-Meteo CAMS and weather]
  Refresh --> DB
  API -. optional rewrite .-> Bedrock
  Archive[OpenAQ archive and historical weather] --> Prepare[Offline ETL]
  Geo[OpenStreetMap and FIRMS] --> Prepare
  Prepare --> Data[Versioned local snapshots]
  Prepare --> ML[Python LightGBM training]
  ML --> Data
  Data --> User
  Data --> API
  Core[Shared TypeScript engine] --> API
  Core --> User
  Core --> Refresh
```

## Data flow

The local equivalent of CloudFront is the Vite proxy. The API listens on loopback, stores forecasts and alerts in memory and writes saved plans under the ignored `services/api/.local/plans` directory. Expired files are no longer served. Physical removal is left to the owner. The AWS stack uses a DynamoDB table with numerical expiry timestamps.

The provider makes two batched requests for the selected venues. A refresh checks dates, coordinates, units, cadence and all 25 hourly points. The previous revision remains available after network failures or incomplete responses. A single conditional write replaces the three-day city snapshot, preventing a reader from combining venues from different refreshes. Changing the city requires a separate partition and a corresponding venue catalogue.

A forecast revision can trigger an alert for a change in the standard plan. The browser checks for revisions every five minutes when visible. Plans store the day that produced the result. A client with a superseded revision receives an error when saving. It can reload to see the new data. The selected day and data source always travel together.

## HTTP surface

All paths are relative to `/api/v1`. Unknown or unavailable dates return a JSON 404. Input is validated before simulation. Requests larger than 16 KiB are rejected.

| Method and path | Purpose |
| --- | --- |
| GET /health, /grounds | Health and venue catalogue |
| GET /forecasts | Current cached CAMS and weather days, or the bundled forecasts |
| GET /grounds/{id}/series?date=YYYY-MM-DD | Observed or regional PM2.5 series with provenance |
| GET /grounds/{id}/forecast?date=YYYY-MM-DD | LightGBM band for held-out dates only |
| POST /simulate, /compare, /optimize, /brief | Server calculations using the same engine as the browser |
| POST /plans, GET /plans/{id} | Save and restore a plan, its estimate and original day |
| GET /alerts?groundId={id}&date=YYYY-MM-DD | Latest material forecast changes for the default practice |

The historical station archive never becomes a current reading. Forecast days use CAMS for the whole day. Model checks are separate replays. No provider synthesizes missing observations or allows a public user to inject an event.
