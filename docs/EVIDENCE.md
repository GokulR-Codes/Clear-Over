# India ground comparison evidence

Frozen model **M2-adv / U2**. Final UTC interval 2026-12-03T00:00:00Z to 2026-12-16T00:00:00Z (exclusive).
Archive screening retained 2,609,136 hours from 303 stations across 45 catalogue areas.

## Decision quality

Across 2050 non-tied simultaneous pairs, Brier was **0.2544**, ECE 0.0538 and abstention 100.0%.
Accuracy on 0 decisions was undefined.
A constant 50% prediction scores 0.25 on binary Brier loss. Ground selection has no demonstrated advantage here.
Use the time curve cautiously. Threshold probabilities are approximations, and the full 24-hour forecast has no prospective validation.

## Held-out monitors

80% coverage was **80.7%** across 2709 held-out cases. The worst block was **west** at 78.9% (261 cases).

| Model | Slice | n | RMSE | MAE | Bias | Median AE | CRPS | Log CRPS | 80% coverage | Width |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| B0 | all | 2709 | 38.62 | 26.30 | 3.17 | 17.82 | 20.26 | 0.338 | 80.5% | 102.8 |
| B0 | stale/distant | 1198 | 40.64 | 27.78 | 3.67 | 18.15 | 21.18 | 0.363 | 80.8% | 110.9 |
| B1 | all | 2709 | 30.00 | 20.31 | 2.66 | 14.04 | 15.55 | 0.267 | 79.3% | 72.3 |
| B1 | stale/distant | 1198 | 32.23 | 21.38 | 2.46 | 14.79 | 16.13 | 0.282 | 80.1% | 78.1 |
| M1 | all | 2709 | 28.10 | 19.43 | -2.89 | 13.66 | 15.07 | 0.267 | 81.1% | 68.3 |
| M1 | stale/distant | 1198 | 29.94 | 20.21 | -3.00 | 14.00 | 15.80 | 0.287 | 81.3% | 72.2 |
| M2 | all | 2709 | 27.98 | 19.11 | -3.85 | 13.11 | 14.58 | 0.259 | 80.2% | 64.7 |
| M2 | stale/distant | 1198 | 29.87 | 19.90 | -3.88 | 13.14 | 15.12 | 0.277 | 80.1% | 67.8 |
| M2-adv | all | 2709 | 27.99 | 19.14 | -2.88 | 13.09 | 14.42 | 0.259 | 80.7% | 66.1 |
| M2-adv | stale/distant | 1198 | 29.92 | 20.02 | -3.26 | 13.47 | 15.09 | 0.277 | 81.5% | 70.3 |
| M2-separable | all | 2709 | 28.00 | 19.13 | -3.89 | 13.10 | 14.59 | 0.260 | 80.3% | 64.8 |
| M2-separable | stale/distant | 1198 | 29.89 | 19.91 | -3.91 | 13.06 | 15.14 | 0.277 | 80.1% | 67.8 |

Units are µg/m³ except log CRPS and coverage. Hard cases require ≥5 km and ≥3 hours. Counts include masked repetitions.

## Paired uncertainty

95% day-block bootstrap intervals for frozen minus comparator loss on hard cases. Negative favours the frozen model.

- B0 RMSE [-12.685, -9.025]
- B0 CRPS [-6.786, -5.438]
- B1 RMSE [-5.071, -0.110]
- B1 CRPS [-1.767, -0.429]
- M1 RMSE [-0.463, 0.431]
- M1 CRPS [-0.901, -0.536]
- M2 RMSE [-0.112, 0.219]
- M2 CRPS [-0.130, 0.075]
- M2-separable RMSE [-0.137, 0.206]
- M2-separable CRPS [-0.149, 0.064]

The final intervals include zero against separable M2. The test does not establish an advantage for advection.
B2 CAMS and GEOS-CF were NOT RUN without aligned, as-issued historical fields.

## Systems

Offline fit 121.6 s. Artifact 185,027 bytes. Unzipped Linux package 178176981 bytes with zero layers.
Local poll at 2026-12-19T18:44:14.696916Z used 15 OpenAQ requests and returned 427 stations and 40 comparison areas.
Median local inference time per city was 323.2508499968389 ms. AWS cold and warm measurements were NOT RUN.

See [CSV outputs](results/) for every slice, [plots](figures/) and [reproduction steps](INDIA.md).
