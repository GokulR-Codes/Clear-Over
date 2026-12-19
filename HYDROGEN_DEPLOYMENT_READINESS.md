# Operation Clear Over — Deployment Readiness & Compliance Assessment

**Repository**: `d:\Clean Air` (`Clean Air Window / Clear Over`)  
**Assessment Date**: 2026-12-19  
**Deployment Action Taken**: **NONE — Local synthesis and configuration hardening only (`npm run deploy` was NOT executed).**

---

## 1. Executive Readiness Verdict

| Dimension | Status | Summary |
|---|---|---|
| Infrastructure Architecture & Synthesis | `READY WITH CONTROLS` | CDK stack (`infra/lib/cleanair-stack.ts`) synthesizes cleanly (`npm run synth -w @cleanair/infra`) and passes `infra/test/stack.test.ts` (2/2 tests). |
| Content Security Policy (CSP) | `COMPLETE` | Switched CloudFront response policy from `Content-Security-Policy-Report-Only` to enforcing `Content-Security-Policy`; verified `0` CSP violations in Chromium preview after isolating `@cleanair/contracts/constants` from `zod`. |
| Production Data Protection | `NEEDS APPROVAL` (Parameter Selection) | Added opt-in `-c protectData=true` context flag enabling `RemovalPolicy.RETAIN`, DynamoDB PITR (`PointInTimeRecoveryEnabled: true`), and S3 `autoDeleteObjects: false`; sandbox default retains `RemovalPolicy.DESTROY` to preserve ephemeral test cleanup. |
| Cost & Model Governance | `NEEDS APPROVAL` (Parameters) | Added CDK synthesis validation for `alertEmail` and `bedrockModelId`; project owner must supply actual values before any public launch. |
| Third-Party Data & Model Rights | `BLOCKED` (Legal Review) | Unresolved redistribution and station-level licensing questions for historical OpenAQ CPCB/KSPCB records, LightGBM-derived trees, Open-Meteo non-commercial limits, OSM ODbL, and NASA FIRMS citations require human sign-off. |
| Runtime Dependency Security | `COMPLETE` | `npm audit --omit=dev --json` reports `0` vulnerabilities (89 prod dependencies) after upgrading `zod` (`^4.6.7`) and isolating Zod from the browser bundle. |

---

## 2. Infrastructure & Security Review (`infra/lib/cleanair-stack.ts` & `scripts/deploy.mjs`)

### 2.1 Content Security Policy Hardening (Task 11.1)
- **Previous State**: CloudFront attached `Content-Security-Policy-Report-Only` without `media-src`, `object-src`, or `form-action` directives. Additionally, `zod@4` executed `new Function("")` at module load to probe JIT support, which would trigger a `script-src` violation under an enforcing policy if bundled into `@cleanair/web`.
- **Remediations Implemented**:
  1. Extracted pure domain constants and TypeScript interfaces into `@cleanair/contracts/constants` (`packages/contracts/src/constants.ts`) so `@cleanair/web` and `@cleanair/core` have zero runtime `zod` dependency (eliminating `new Function("")` from browser JS).
  2. Switched CloudFront custom header in `infra/lib/cleanair-stack.ts` from `Content-Security-Policy-Report-Only` to enforcing `Content-Security-Policy`:
     ```text
     default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'; font-src 'self' data:; media-src 'self'; object-src 'none'; form-action 'self'; base-uri 'self'; frame-ancestors 'none'
     ```
  3. Verified compatibility against `apps/web/dist` in headless Chromium: styles, Fontsource fonts (`woff2`/`woff`), WebP images, `<video>` (`delivery-desktop.mp4`, `delivery-portrait.mp4`), `<audio>` (`delivery.mp3`), canvas 1200×630 PNG blob export, WebGL2 shaders (`BallRailMarker`), and `/api/v1/*` fetches produced **0 CSP violations**, **0 console errors**, and **0 page errors**.
  4. `'unsafe-inline'` remains scoped strictly to `style-src` for SVG/DOM progress and positioning inline styles (`style={{ '--pos': ... }}`); `'unsafe-inline'` and `'unsafe-eval'` are disallowed in `script-src`.

### 2.2 Infrastructure Data Protection & Cost Implications (Task 11.2)
- **Findings**:
  - `Data` DynamoDB table (`BillingMode.PAY_PER_REQUEST`, 90-day saved plan & 7-day forecast/alert `ttl`) previously hardcoded `RemovalPolicy.DESTROY` and `pointInTimeRecoveryEnabled: false`.
  - `Site` S3 bucket (`BLOCK_ALL`, `enforceSSL: true`) previously hardcoded `RemovalPolicy.DESTROY` and `autoDeleteObjects: true`.
  - API & Refresh Lambda `LogGroup` instances retain logs for `7` days (`RetentionDays.ONE_WEEK`, `RemovalPolicy.DESTROY`), which keeps CloudWatch storage costs minimal while sufficient for operational triage.
  - API Gateway HTTP API enforces route throttling (`ThrottlingRateLimit: 20`, `ThrottlingBurstLimit: 40`), and API handlers reject payloads above 16 KiB.
- **Changes Made**:
  - Added `-c protectData=true` CDK context flag (`infra/lib/cleanair-stack.ts` and `scripts/deploy.mjs`):
    - **Default / sandbox (`protectData` omitted or false)**: preserves `RemovalPolicy.DESTROY`, `autoDeleteObjects: true`, and `pointInTimeRecoveryEnabled: false` for disposable test stacks and clean `cdk destroy`.
    - **Production (`-c protectData=true`)**: applies `RemovalPolicy.RETAIN` (`DeletionPolicy: Retain`, `UpdateReplacePolicy: Retain`) to both the DynamoDB table and S3 site bucket, sets `autoDeleteObjects: false` on S3, and enables DynamoDB continuous backups (`PointInTimeRecoveryEnabled: true`). Verified in `infra/test/stack.test.ts`.
- **Cost & Operational Recommendations**:
  - DynamoDB PITR bills on table storage size (small for 90-day TTL plan records + 7-day forecast cache, typically well under \$1–2/month at low traffic).
  - For public exposure, consider adding AWS WAF on CloudFront to protect `POST /api/v1/plans` and `/api/v1/brief` against write-amplification beyond API Gateway's 20 req/s / 40 burst throttle.

### 2.3 Required Deployment Parameters & Validation (Task 11.3)
- **`alertEmail`**: Optional CDK context parameter (`-c alertEmail=ADDRESS`) provisioning `AWS::Budgets::Budget` (`USD 20` monthly budget, email notification at 80%). Now validated at synthesis time with `/^[^\s@]+@[^\s@]+\.[^\s@]+$/` (`infra/test/stack.test.ts` confirms invalid strings fail cleanly before deploy). *Note: AWS Budgets sends alerts only; it is not a hard spending cap.*
- **`bedrockModelId`**: Optional CDK context parameter (`-c bedrockModelId=MODEL_ID`) enabling optional template rewriting in the Captain's Brief Lambda. Validated against `/^[A-Za-z0-9._:/-]+$/`. Remains disabled (no `bedrock:InvokeModel` IAM permission synthesized) unless supplied.
- **Deploy Script Gatekeeping**: `scripts/deploy.mjs` accepts `-c bedrockModelId=...`, `-c alertEmail=...`, and `-c protectData=...`, checks `aws sts get-caller-identity`, runs build + `cdk deploy`, and runs post-deploy smoke verification. **Not invoked during Operation Clear Over.**

---

## 3. Third-Party Rights, Licensing & Attribution Review (Phase 11)

Summary based on `docs/LICENSES_AND_ATTRIBUTION.md`, `docs/DATA_SOURCES.md`, `docs/CLEAR_OVER_ASSETS.md`, and `ml/README.md`:

| Source / Asset | Origin | Current Project Usage | Published Terms / License | Attribution Required | Redistribution / Commercial Limits | Unresolved Questions / Action Required |
|---|---|---|---|---|---|---|
| **CPCB & KSPCB via OpenAQ** | Central Pollution Control Board & Karnataka State Pollution Control Board station telemetry archived on OpenAQ S3 (`locationid` 6975, 6983, 5548). | Aggregated hourly PM2.5 bins (`38` complete dates + `251` station-day incident scan), station metadata, and historical replay fixtures; raw files excluded. | Upstream agency obligations retained under OpenAQ Terms; `data.gov.in` real-time resource does **not** establish a blanket GODL-India grant for historical OpenAQ archives. | Credit `CPCB / KSPCB via OpenAQ` and nearest station/distance (present in app, PNG ticket, and docs). | **Unverified** redistribution rights for historical derived station records and bundled incident extracts. | **Action**: Obtain legal clearance confirming rights to host/redistribute historical station extracts & derivative outputs; keep repository private until resolved. |
| **OpenAQ Archive Platform** | OpenAQ public AWS S3 archive (`docs.openaq.org/aws/about`). | Batch historical PM2.5 acquisition script (`scripts/data`). Not queried at browser or Lambda runtime. | OpenAQ Terms of Use (`docs.openaq.org/about/terms`). | Acknowledge OpenAQ alongside upstream station boards. | Subject to upstream CPCB/KSPCB terms retained by OpenAQ. | **Action**: Verify archive reuse & attribution text satisfy OpenAQ Terms for public web/PNG exports. |
| **Open-Meteo (CAMS Global & Weather)** | Copernicus Atmosphere Monitoring Service (CAMS Global) & Open-Meteo historical/forecast weather APIs. | Forward 3-day hourly PM2.5 forecasts (`GET /api/v1/forecasts`, EventBridge 30-min refresh) plus historical meteorological covariates (`temperature`, `humidity`, `pressure`, `rain`, `wind`, `boundary layer height`). | Free API endpoint is **non-commercial only** subject to published request limits (`open-meteo.com/en/terms`); underlying CAMS/weather outputs under **CC BY 4.0**. | Credit `CAMS Global via Open-Meteo` and `Open-Meteo weather (CC BY 4.0)` (present in UI footer/source panel and share ticket). | Public/commercial hosting requires verifying volume limits or upgrading to an Open-Meteo commercial API plan; CC BY 4.0 share/adapt attribution must travel with exported outputs. | **Action**: Confirm whether intended deployment qualifies as non-commercial under Open-Meteo terms and whether request rate fits free tier limits. |
| **OpenStreetMap (OSM)** | Overpass API snapshots (`openstreetmap.org/copyright`), ways `389344289`, `28126916`, `97948550`. | Schematic venue centers, road geometry, and land-use features within `850 m`, reprojected into normalized schematic map SVG coordinates (no map tiles bundled). | **ODbL 1.0** (`opendatacommons.org/licenses/odbl/1-0/`). | `© OpenStreetMap contributors` visible near map / evidence view & docs. | **ODbL Share-Alike**: if the derived spatial database (`venues`/`features`) is publicly distributed, examine whether ODbL share-alike obligations apply to the derived dataset. | **Action**: Confirm whether bundled schematic coordinate dataset counts as a Produced Work vs Derivative Database under ODbL 1.0. |
| **NASA FIRMS (NOAA-20 VIIRS)** | NASA LANCE FIRMS active fire archive (`firms.modaps.eosdis.nasa.gov`). | Filtered historical fire detections within `25 km` converted to IST with approximate venue distance (`11–18 Dec 2026` snapshot). Never alters concentration math. | NASA Earthdata / LANCE FIRMS citation & disclaimer guidelines (`Readme.pdf`). | Acknowledge `NASA LANCE FIRMS, NOAA-20 VIIRS active fire detections` and citation guidance. | Must retain source citation and avoid implying NASA endorsement or real-time causal proof. | **Action**: Verify exact citation string required in exported reports/PNG tickets if historical detections appear on a shared ticket. |
| **LightGBM-Derived Model Artifacts** | Microsoft LightGBM `4.6.0` (`ml/train.py`, exported to pure TypeScript in `packages/forecast/src/model*.ts`). | Runs historical held-out evaluation on `17` & `21 Nov 2026` (P10/P50/P90 quantile trees, 5 km distance-weighted conformal radii, 220 parity samples). No Python/native library runs in production. | LightGBM upstream framework is **MIT License**; trained trees & calibration outputs inherit underlying training-data questions (OpenAQ station PM2.5 + Open-Meteo weather). | Retains evaluation methodology disclosure & peak-error caveat (`MAE 45.87` vs persistence `30.00` on top 10% hours). | Releasing serialized model weights derived from CPCB/KSPCB/OpenAQ + Open-Meteo data depends on whether training inputs permit public model weight distribution. | **Action**: Review data-derived model weight redistribution alongside historical OpenAQ & Open-Meteo terms. |
| **Original App Media & OSS Libraries** | Original procedural cricket video/audio/illustrations (`scripts/cricket-scene.mjs`, `render-cricket.mjs`), Three.js, Fontsource, React, DnD Kit. | Bundled UI, intro MP4/WebP/JPEG/MP3, procedural 3D sphere, self-hosted Latin webfonts (`CLEAR_OVER_ASSETS.md`). | Upstream OSS licenses (MIT/OFL/Apache-2.0 for bundled packages); original procedural assets created for project (no third-party footage/voices). | Fontsource & upstream notices retained in packages. | Project owner controls application source license; bundled original media grants no implicit public OS license in private repo state. | **Action**: Attach explicit repository license only after third-party data rights above are cleared. |

---

## 4. Pre-Deployment Prerequisites & Final Recommendation

Before any future authorization to run `npm run deploy`:
1. **Resolve Legal / Data Sign-Off**: Obtain written project-owner confirmation covering OpenAQ historical CPCB/KSPCB redistribution, LightGBM derived trees, Open-Meteo free vs commercial tier eligibility, and OSM ODbL 1.0 obligations. Keep repository and preview artifacts private until cleared.
2. **Supply Production Parameters**: Choose real `alertEmail`, optional regional `bedrockModelId` (if Bedrock rewriting is desired), and pass `-c protectData=true` so DynamoDB PITR and S3/DynamoDB `RemovalPolicy.RETAIN` are active.
3. **Complete Manual Hardware & Assistive-Tech Pass**: Execute remaining unchecked items in `docs/QA_CHECKLIST.md` (`NVDA`, `VoiceOver`, physical `iOS Safari`, `Android Chrome`, `macOS Safari`).
4. **Verify Staging After Deploy**: Immediately run `npm run smoke -- https://<cloudfront-domain>` and inspect CloudFront `Content-Security-Policy` headers on `/` and `/p/<id>`, plus verify an EventBridge refresh cycle and SNS/Budgets alert email subscription.

**Deployment Recommendation**: **HOLD FOR APPROVAL & LEGAL CLEARANCE.** Technical engineering, enforcing CSP, data-protection controls (`-c protectData=true`), runtime dependency hygiene (`0` prod vulnerabilities), and CDK synthesis are verified ready for staging once licensing approvals and target account parameters are provided.
