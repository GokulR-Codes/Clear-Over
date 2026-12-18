# Dataset attribution and publication limits

| Dataset | Credit and terms | What is included |
| --- | --- | --- |
| [OpenAQ archive](https://docs.openaq.org/aws/about) | Central Pollution Control Board and Karnataka State Pollution Control Board via OpenAQ. [OpenAQ terms](https://docs.openaq.org/about/terms) retain upstream obligations. | Aggregated station hours, metadata, incident report and model inputs. Raw files are excluded. |
| [CAMS Global](https://open-meteo.com/en/docs/air-quality-api) | Copernicus Atmosphere Monitoring Service via Open-Meteo. [Data attribution](https://open-meteo.com/en/terms) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). | Date and location subsets of the forecast. |
| [Open-Meteo weather](https://open-meteo.com/en/docs/historical-weather-api) | Weather data by Open-Meteo, CC BY 4.0. | Selected fields aligned to IST hourly bins. |
| [OpenStreetMap](https://www.openstreetmap.org/copyright) | © OpenStreetMap contributors, [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). | OSM-derived ground and road geometry, reprojected into schematic coordinates. Retain attribution and applicable share-alike terms for the derived database. |
| [NASA FIRMS](https://firms.modaps.eosdis.nasa.gov/download/) | NASA LANCE FIRMS, NOAA-20 VIIRS active fire detections. [Readme and citation](https://firms.modaps.eosdis.nasa.gov/download/Readme.pdf). | Filtered detections, with time converted to IST and approximate venue distances. |

The separate [data.gov.in real-time resource](https://data.gov.in/resource/real-time-air-quality-index-various-locations) does not by itself establish a blanket GODL-India grant for every historical OpenAQ station record. I could not verify unrestricted redistribution of this exact upstream archive. Keep the repository private until rights for the derived station data and model artifacts are confirmed. No permission to relicense third-party data is implied.

Open-Meteo's free endpoint is for non-commercial use subject to its published limits. Review the [service terms](https://open-meteo.com/en/terms) before commercial deployment. Source-code licensing remains with the project owner.
