# India practice windows

**{{model}}** estimates hourly ambient PM2.5. It cannot establish personal exposure, medical safety or cause. The configurable 60 µg/m³ value is an illustrative planning threshold. It is not an hourly health standard.

## Validation and limits

The city catalogue defines the geographic scope. Station coverage changes over time. An exact normalized CPCB name must match one OpenAQ coordinate. Coordinates are rounded to four decimals, replacement IDs share lineage and ambiguous mappings are excluded. Named city groups can contain far-apart venues. A venue needs a monitor within 50 km. There is no per-city calibration guarantee.

The 2025–26 CPCB quarterly-hour series uses UTC hour ends and at least one valid quarter. We reject missing/nonfinite and negative PM2.5, simultaneous PM10 below PM2.5, and values above 1,500 µg/m³. The ceiling preserves high winter peaks but may censor genuine extremes. Identical consecutive hourly values are suppressed from the sixth onward. Live polling uses latest valid samples, so sampling and aggregation differ. Live station timestamps are report times, not verified provider publication times.

Training excludes reserved target stations for the entire fit. Geographic sectors use local bearings about the station centroid. One complete sector per eligible area is reserved plus a second station when needed for pairs. Other held sites may be neighbours in a single-site case. Spatial tests exclude the full sector. The worst block was **{{sector}}**. Coverage may degrade in sparse, stale and unrepresented areas. Sampling rotates lags every six hours with staggered cities, masks neighbours below each distance boundary and deduplicates repeated buckets. History stops at the target, with the nearest report forced back by 0/1/3/6/12 h. Tied readings are excluded from binary comparisons. Calibration and test share reserved locations on disjoint dates. Day bootstrap intervals account for within-day repeats but only cover one short final period.

## Inference

The as-issued feature join requires receipt by prediction time and complete regional and weather histories. Historical Open-Meteo and NASA data without verified publication times are excluded. The fitted trend uses coordinates, IST hour, weekend and annual phase. Wind shifts past monitors using their observed vectors, with zero drift for missing wind. The regional-day planner remains separate. The training holdout compares 90 days and full history, ridge, quadratic spline ridge and shallow numeric LightGBM exported as JSON. The simplest mean within 1% of the best log RMSE qualifies. B0/B1 residual variances and spatial error correlations use training errors. GP fitting uses a sum of small local Gaussian marginal log likelihoods, two bounded L-BFGS-B starts, and Cholesky with escalating jitter. A challenger needs over 1% lower overall and hard CRPS and no higher hard RMSE in training validation. See [selection](../docs/results/selection.csv) and [trend](../docs/results/trend.csv).

The GP conditions on residuals at observation time. Latent covariance excludes instrument noise. Held-out monitor scoring adds the fitted nugget variance. Intervals use absolute standardized errors and finite-sample global or locally weighted quantiles. Local ESS estimates weight concentration and cannot prove coverage under shift. Calibration compares Winkler scores and tunes neighbour count and bandwidth on a forward half-split. CRPS scores the underlying shifted lognormal predictive law. Conformal wrappers change intervals only. Nonnegative displayed quantiles clip the tiny negative tail. Threshold probability uses a normal approximation scaled to the selected 80% width. The 24-hour strip holds input observations fixed. It flags leads outside the tested lag range and excludes them from highlighted hours.

Both grounds share one latent posterior. Difference variance includes the cross-covariance. A calibration-only normal vs four-degree Student-t comparison fits temperature by Brier loss and checks ECE. Abstention on the final pairs was **{{abstention}}**. The model has no proven ability to pick the cleaner ground. A low-support or out-of-range forecast cannot trigger a switch. Pairwise thresholds are 0.80 and 0.20.

## Runtime and credits

The deployment uses NumPy and SciPy for inference, with the Lambda-provided AWS SDK. Dense Cholesky is practical at these local network sizes. Variational quantum circuits and deep graph kriging would add dependencies and unverified complexity. Reconsider only with isolated, aligned held-out tests showing significant CRPS and calibration improvement at acceptable runtime and package size. No M3 promotion was attempted.

- [OpenAQ v3](https://docs.openaq.org/resources/latest) and attributed Indian providers including CPCB. Preserve original provider rights and returned licence fields.
- [Vonter / india-cpcb-aqi](https://github.com/Vonter/india-cpcb-aqi/blob/main/DATA.md), ODbL 1.0 database, underlying CPCB rights retained. Derived observation tables follow [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Verify individual rights before redistribution.
- [Open-Meteo](https://open-meteo.com/en/docs/air-quality-api), CC BY 4.0, CAMS Global and Copernicus. Free endpoints for non-commercial use only. Global CAMS is regional, not pitch-resolution.
- [NASA GMAO GEOS-CF](https://fluid.nccs.nasa.gov/cf/api/) v2 surface PM25_RH35. No WAQI data or unverified AQI indices enter training.
