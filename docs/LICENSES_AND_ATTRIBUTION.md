# Dataset attribution and publication limits

| Dataset | Credit and terms | What is included |
| --- | --- | --- |
| [OpenAQ archive](https://docs.openaq.org/aws/about) | Central Pollution Control Board and Karnataka State Pollution Control Board via OpenAQ. [OpenAQ terms](https://docs.openaq.org/about/terms) retain upstream obligations. | Aggregated station hours, metadata, incident report and model inputs. Raw files are excluded. |
| [CAMS Global](https://open-meteo.com/en/docs/air-quality-api) | Copernicus Atmosphere Monitoring Service via Open-Meteo. [Data attribution](https://open-meteo.com/en/terms) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). | Date and location subsets of the forecast. |
| [Open-Meteo weather](https://open-meteo.com/en/docs/historical-weather-api) | Weather data by Open-Meteo, CC BY 4.0. | Selected fields aligned to IST hourly bins. |
| [OpenStreetMap](https://www.openstreetmap.org/copyright) | © OpenStreetMap contributors, [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). | OSM-derived ground and road geometry, reprojected into schematic coordinates. Retain attribution and applicable share-alike terms for the derived database. |
| [NASA FIRMS](https://firms.modaps.eosdis.nasa.gov/download/) | NASA LANCE FIRMS, NOAA-20 VIIRS active fire detections. [Readme and citation](https://firms.modaps.eosdis.nasa.gov/download/Readme.pdf). | Filtered detections, with time converted to IST and approximate venue distances. |
| LightGBM-derived model artifacts (`ml/train.py`, `packages/forecast/src/model*.ts`) | Microsoft LightGBM 4.6.0 framework (upstream MIT license) used offline to fit three quantile gradient-boosted tree models on OpenAQ CPCB/KSPCB station PM2.5 + Open-Meteo historical weather inputs. | Pure TypeScript exported decision trees, distance-weighted calibration radii, and 220 parity samples (no Python or native binary shipped). |

The separate [data.gov.in real-time resource](https://data.gov.in/resource/real-time-air-quality-index-various-locations) does not by itself establish a blanket GODL-India grant for every historical OpenAQ station record. I could not verify unrestricted redistribution of this exact upstream archive. Keep the repository private until rights for the derived station data and model artifacts are confirmed. No permission to relicense third-party data is implied.

Open-Meteo's free endpoint is for non-commercial use subject to its published limits. Review the [service terms](https://open-meteo.com/en/terms) before commercial deployment. Source-code licensing remains with the project owner.

## Clear Over release review

See the [original media manifest](CLEAR_OVER_ASSETS.md) for rendering sources, local files and credits (including procedural Three.js cricket ball geometry, synthesized delivery audio/video, and Fontsource web fonts). Before any distribution, establish which station-specific terms cover the historical CPCB/KSPCB records, aggregation, LightGBM-derived model weights/trees, calibration radii, parity examples and cached inputs. Confirm how required source notices will travel with exported tickets, shared plans and copied datasets. Check whether the intended use and request volume fall within the applicable Open-Meteo non-commercial/commercial service terms, and review attribution/share-alike obligations for OpenStreetMap-derived geometry and NASA FIRMS citations. These are unresolved legal questions requiring project-owner approval. This local build makes no change to publication status or third-party rights.
