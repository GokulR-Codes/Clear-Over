# India monitor comparison

The existing React planner, Node API, recorded Bengaluru replay, national city drawer, CAMS forecast, shared plans and exposure calculations remain in place. The optional Python poller reads all venues from [the same TypeScript catalogue](../packages/contracts/src/india.ts). [Configuration](../config/city.yaml) is JSON-compatible YAML. The venue coordinates define each search area. Change the catalogue once, then rebuild the Lambda asset. All 28 states and eight union territories remain selectable. A city listing does not imply nearby observations.

## Local use

Use Node 24 and Python 3.12 from the repository root. Install the analysis tools for reproduction, or just NumPy and SciPy to serve the committed artifact.

```sh
npm ci
python -m pip install -r config/requirements.txt
python -m pytest tests -q
npm run typecheck
npm test -w @cleanair/api -w @cleanair/web -w @cleanair/infra
npm run dev
```

Set OPENAQ_API_KEY in the ignored root .env or the shell before starting. See [.env.example](../.env.example). Get a personal key from [OpenAQ](https://explore.openaq.org/). Never expose it to Vite. No data.gov.in key is needed. For an offline replay set REFRESH_FORECAST=off. With a key, npm run dev starts a background national poll immediately and every 30 minutes. Allow the first poll to finish. The frontend refreshes comparison results every five minutes and on selection changes. For a single poll with the dev servers stopped, use `python -m src.lambda.handler`. Run only one poller per key. Quotas are enforced per cache, so independent deployments cannot coordinate consumption.

Select a forecast date, future practice hour and second ground. The dashboard uses the next whole IST hour. It keeps the original session dose calculations separate from the new hourly monitor comparison. Example API contract, replacing the date with a future forecast date:

```text
GET /api/v1/india/compare?city=new-delhi&a=del-kotla&b=del-palam&date=YYYY-MM-DD&start=360
```

The API validates venue membership, order and start minutes. [GroundComparison](../packages/contracts/src/india.ts) contains either an indeterminate reason or joint probability, medians, intervals, distance, monitor timestamp and age at issue, ESS, support warnings, 24 time points and a best supported hour if available. Snapshots expire after one hour. Missing coverage, expired snapshots and past dates never borrow another city’s readings. Low support or tested-lag overruns force abstention. The threshold is adjustable in configuration. The time strip describes single hours, not cumulative multi-hour exercise risk.

## Reproduce the independent evaluation

Run in a fresh workspace with an empty cache for a new experiment. Published evidence is in [EVIDENCE.md](EVIDENCE.md) and limitations in [MODEL_CARD.md](MODEL_CARD.md). The final step writes no trained parameters. An existing final marker prevents another test pass in the same cache.

```sh
python -m src.ingest.archive
python -m src.eval.fit
python -m src.eval.calibrate
python -m src.eval.final
python -c "from src.eval.metrics import tables; tables()"
python -m src.lambda.handler
python -m src.lambda.package
python -m src.eval.report
```

- [Audit](results/data_audit.json) records source URLs, file hashes, screen counts, gap and update-lag distributions, quotas and the measured local poll. Archive ingestion downloads about 850 MB. Upstream annual files and OpenAQ listings change. Preserve the original cached Parquet and coordinate inventory for an exact replay. The evaluated host used NumPy 2.5.2, SciPy 1.17.1, pandas 2.2.3, LightGBM 4.7.0 and DuckDB 2.0.1. The deployment uses the pinned manylinux wheels in the package script.
- [Selection](results/selection.csv) uses the last seven training days. [Calibration](results/calibration.csv) uses two time-ordered halves of the middle split. [Monitor errors](results/metrics.csv), [pair decisions](results/pair_metrics.csv), [reliability](results/reliability.csv), [bootstrap](results/bootstrap.csv) and [telemetry](results/telemetry.csv) are computed outputs. Empty slice cells mean no eligible cases. Raw [point](results/points.csv.gz) and [pair](results/pairs.csv.gz) tables are gzip CSV. The t field counts hours since the UTC epoch. A blank sector identifies the ordinary site holdout. The sector rows are extra stress tests.
- The original [CPCB archive](https://github.com/Vonter/india-cpcb-aqi/blob/main/DATA.md) is used exclusively for raw pollutant concentrations. The keyless archive replaces the need for an optional government API key. Never substitute AQI or daily aggregates. [OpenAQ v3](https://docs.openaq.org/resources/latest) provides the live network. Sensor matches are filtered against the national inventory since the parameter latest feed is global. The current poll uses latest samples and does not reconstruct missing intermediate measurements.
- B2 historical ablation is **NOT RUN**. A model initialization date alone cannot prove the forecast was available at issue. To build prospective data, run `python -m src.ingest.regional --count 10 --batch 0` and rotate batches through the matched station list. Repeat in subsequent forecast cycles within quotas. Actual receipt stamps are retained. After obtaining overlapping raw CPCB measurements, set new split dates and use `python -m src.eval.regional` in that independent experiment for B0/B1/B2 aligned results under .cache/india. No regional trend is deployed from this unvalidated experiment. The present model uses the observation and time features in the model card.
- Optional challengers M3 and quantum or graph experiments were excluded. No deployed AWS latency or validation of future-hour threshold probabilities is claimed.

## Existing CDK stack

The Python service is opt-in. The current Node stack continues to synthesize without Python. Store an OpenAQ key as an AWS SSM SecureString using the default SSM encryption key. Only its path enters CDK. Build and synthesize with

```sh
python -m src.lambda.package
python -m src.lambda.package --check .cache/lambda
npm run synth -w @cleanair/infra -- --no-lookups -c openAQParameter=/cleanair/openaq
```

The [shell check](../scripts/verify_lambda_size.sh) also accepts unzipped layer directories. The deployed asset has zero layers, a 262,144,000-byte exclusive limit and a dedicated allowlist of source files. It uses AWS-provided boto3, NumPy, SciPy, a JSON model and the generated catalogue. Never point the asset at the repository root. To deploy, supply the same CDK context when running CDK deploy with authorized AWS credentials. No AWS deploy is performed by these commands.

EventBridge invokes one national poller every 30 minutes with concurrency one. DynamoDB uses the existing table and ttl attribute. CITY#id stores OBS#time#sensor and the latest NOW snapshot. GROUND#id stores FCST#issue. COMP#a#b stores the ISO issue time and an hourly series. A short-lived INDIA/POLL row preserves quota history and sensor lineage across cold starts. [Amplify configuration](../infra/amplify.yml) is optional. Keep the existing CloudFront delivery or configure a same-origin /api rewrite to the HTTP API before the SPA fallback.

[Open-Meteo](https://open-meteo.com/en/pricing) free API usage is non-commercial. Preserve provider attribution and underlying data rights as described in the model card.
