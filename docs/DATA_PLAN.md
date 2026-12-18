# Bengaluru data selection

Before scanning readings, use the nearest selected PM2.5 monitor to each mapped venue within 5 km. Screen 1 October 2025 through 31 January 2026 and 1 October 2026 through the latest complete available day in December 2026. Evaluate starts at 06, 10, 14 and 18 IST. Flag rises of at least 15 µg/m³ and 30% from a positive baseline to the largest reading one or two hours later. A rise does not establish a cause.

Require at least 90% of hours, reject negative values and six consecutive identical hourly values. Require all 25 points including next midnight for app replay and complete four-window comparisons. Count rejected days separately. Rank days by largest absolute rise, then by date. Keep recorded days separate from forecasts, with no invented readings, events or station coordinates.

## Rebuild the snapshots

From the root run the following with Node.js 24 and Python 3.12 installed.

```sh
npm run data:archive
npm run data:report
npm run data:forecast
npm run data:fires
```

Then [retrain](../ml/README.md), build and test. The application runs with the checked-in derived files without any of these network calls. OpenAQ, Overpass, Open-Meteo and NASA FIRMS were accessed without accounts. Fetching new forecasts intentionally changes their dates. Historical coverage can change if providers revise files. Review the coverage report, model results and recorded examples after regeneration.

- `scripts/data/settings.mjs` selects pitches, stations and dates. The archive script lists available public S3 objects, limits concurrent transfers, checks decompression and caches raw CSV files. The context script saves timestamped Overpass and historical weather responses. The ignored cache is reused on repeat runs.
- `prepare.mjs` groups µg/m³ values by the local hour of the source timestamp. It averages unique samples within each bin to three decimals and records sample counts. Bins can have partial coverage. The next midnight uses its own real observations. There is no imputation, time-of-day scaling or station mixing.
- Recorded replays require all 25 PM2.5 and weather bins at every venue. The full incident scan uses all complete station-days, including those with gaps at other stations. Training can use valid individual hours even if the whole day cannot be replayed. The feature builder preserves missing lag positions.
- Forecasts use a separate provider, never a past monitoring day with a new date. When upstreams fail, the API retains existing snapshots and the browser exposes retrieval time. An archived forecast remains labelled with its original date.
- NASA FIRMS is a separately refreshed, dated context file. It has no effect on estimates, alerts or predictions.

To add another venue, choose a mapped cricket way and a verified PM2.5 station, update the catalogue and regenerate the entire set. Check the new common-date intersection before publishing. Continue to use separate partitions and location selections for additional cities.
