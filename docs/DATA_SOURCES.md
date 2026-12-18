# Bengaluru data sources

The acquisition scripts ran on 18 December 2026 IST. Data files under `packages/forecast/data/` are derived snapshots. Raw archives stay in the ignored local cache. No authentication credentials were used.

## Station observations

[OpenAQ's public AWS archive](https://docs.openaq.org/aws/about) publishes daily compressed station files. [Example source CSV](https://openaq-data-archive.s3.amazonaws.com/records/csv.gz/locationid=6975/year=2026/month=11/location-6975-20261108.csv.gz). The pipeline uses location ID, sensor ID, station name, coordinates, timestamp, parameter, units and value. The station file timestamps include the IST offset. The most recent retrieved station files were dated 14 December. The archive cannot establish conditions right now.

| Mapped pitch | Centre (latitude, longitude) | Selected monitor | Distance | Nearest sampled named road | Complete station-days |
| --- | --- | --- | ---: | --- | ---: |
| [St. John's Grounds](https://www.openstreetmap.org/way/389344289) | 12.9277533, 77.6170906 | [Silk Board, KSPCB](https://explore.openaq.org/locations/6975) | 1.313 km | Hosur Road | 66 |
| [M Chinnaswamy Stadium](https://www.openstreetmap.org/way/28126916) | 12.9788293, 77.5995257 | [Hombegowda Nagar, KSPCB](https://explore.openaq.org/locations/6983) | 4.595 km | Queen's Road | 100 |
| [Sarakki Pitch](https://www.openstreetmap.org/way/97948550) | 12.9089335, 77.5811366 | [BTM Layout, CPCB](https://explore.openaq.org/locations/5548) | 1.595 km | 11th B Cross Road | 85 |

The nearest of these three selected monitors supplies the historical proxy. The importer checks the ranking and rejects a distance above 5 km. Distances use a local equirectangular approximation. The 3 km near/far distinction describes proximity in a historical replay. It is not a verified spatial correlation radius or a freshness score. A map listing does not establish public access to a pitch.

## Quality checks and incident scan

The two windows cover 201 calendar days per station. Of 603 possible station-days, 251 had complete PM2.5 and weather through the following midnight, and 352 were excluded. The 25th point uses the following day's first bin. Some hours have only one sample. No value was invented to fill an outage. The native monitor QA flags were unavailable in these files.

The predeclared [rise rule](DATA_PLAN.md) found 39 qualifying station-days and 212 without a qualifying rise. There were 23 matches across the 38 common dates shown by the app. Counts represent station-days, so several can fall on the same date. [All matches](incidents.json) include 25 hourly values, both estimates for each preset, and replay availability. [Coverage](coverage.json) records the raw CSV digest, row counts and omissions.

| Date | Monitor | IST hours | PM2.5 change (µg/m³) | Quick / hourly mass (µg) |
| --- | --- | --- | --- | --- |
| 8 Nov 2026 | Silk Board | 18–20 | 50.25 → 225.5 | 260.0 / 589.3 |
| 24 Jan 2026 | Hombegowda Nagar | 06–08 | 48.5 → 147 | 251.0 / 383.1 |
| 9 Nov 2026 | Silk Board | 18–20 | 71 → 155.5 | 367.4 / 571.2 |

## Model and environmental context

- [CAMS Global through Open-Meteo](https://open-meteo.com/en/docs/air-quality-api) supplies `pm2_5` in µg/m³. The bundled forecast covers 18–20 December 2026 IST through the next midnight. Two venues returned the same grid coordinates. No street-level adjustment is applied.
- [Open-Meteo historical weather](https://open-meteo.com/en/docs/historical-weather-api) and [forecast weather](https://open-meteo.com/en/docs) supply temperature, relative humidity, pressure, rain, wind speed and direction and boundary layer height. These are model fields. Boundary layer height gives context only. No inversion is inferred.
- [OpenStreetMap via Overpass](https://wiki.openstreetmap.org/wiki/Overpass_API) supplies cricket way centres, named major road geometry and selected industrial or construction land use within 850 m. The nearest named road uses sampled nodes. These features do not measure traffic volume or emissions. No administrative boundaries or map tiles are used.
- [NASA FIRMS active fire data](https://firms.modaps.eosdis.nasa.gov/active_fire/) supplied a [South Asia NOAA-20 VIIRS feed](https://firms.modaps.eosdis.nasa.gov/data/active_fire/noaa-20-viirs-c2/csv/J1_VIIRS_C2_South_Asia_7d.csv). The file spanned parts of 11–18 December 2026 IST. Of 15,455 rows, nine distinct nominal/high-confidence detections fell within 25 km of at least one venue, yielding 22 venue associations. No link to the November rise was established. The data never change concentrations.
- The [US EPA inhalation overview](https://www.epa.gov/expobox/exposure-assessment-tools-routes-inhalation) gives background. The existing 20, 35, 45 and 65 L/min rates are illustrative inputs, not measured breathing rates for these athletes. No AQI categories or health thresholds enter the calculation.

National boundaries, live traffic counts, a satellite aerosol layer and unverified pollution causes are outside the calculation. The keyless pipeline does not require data.gov.in, Google Maps, private APIs or access to a personal account.
