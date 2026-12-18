# LightGBM training and evaluation

The checked-in TypeScript runtime scores three numerical LightGBM quantile models trained on actual PM2.5 observations. It runs historical checks on 17 and 21 November 2026. Regional CAMS supplies the current planning forecast because the public station archive lags real time.

## Retrain from the repository root

```sh
npm run data:archive
python -m venv .venv
.venv\Scripts\python -m pip install -r ml/requirements.txt
.venv\Scripts\python ml/train.py
npm run data:report
npm test -w @cleanair/forecast
```

Use `.venv/bin/python` on Unix. The original fit used Python 3.12 and LightGBM 4.6.0. The raw inputs remain in `.cache` and `ml/data`. The script exports compact numerical trees, calibration radii, feature order and first-hour inputs for full held-out days. It also writes 220 native parity predictions. The model needs no Python or native library in production.

## Method

Three stations contributed 10,799 station-hours. A regular grid keeps gaps in place. Each example uses the latest available reading at the origin, prior lags, six-hour statistics, station longitude, origin weather, target calendar fields and a 1–24 hour horizon. The target is a future station bin. No future weather or future readings are supplied as predictors. Weather is retrospective model output, so this evaluation cannot establish live performance.

Split chronologically on unique hours at 70% and 85%. Training ends before 16 October 2026 at 06:00 IST. Calibration ends before 16 November 2026 at 07:00 IST. Pairs crossing a split are removed. For each station distance, calibration uses an exponentially distance-weighted quantile of the maximum lower/upper miss, with a 5 km bandwidth and a nonnegative radius. The result has no formal coverage guarantee for other places, times or integrated session totals.

| Held-out metric | LightGBM | Last observed value |
| --- | ---: | ---: |
| MAE (µg/m³) | 11.70 | 13.14 |
| RMSE (µg/m³) | 18.72 | 21.05 |
| MAE in highest 10% of observed hours (µg/m³) | 45.87 | 30.00 |

There were 30,369 overlapping forecast pairs in the test partition. They are not independent samples. Raw P10–P90 coverage was 63.9%, rising to 77.2% after adjustment for a nominal 80% interval. Major peak errors remain. Do not use the model to rule out pollution spikes. See [exact results](../docs/model-metrics.json).
