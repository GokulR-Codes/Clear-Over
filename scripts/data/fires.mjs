import { readFileSync, writeFileSync } from 'node:fs';
import { download } from './settings.mjs';

const dir = 'packages/forecast/data/';
const grounds = JSON.parse(readFileSync(dir + 'grounds.json'));
const url =
  'https://firms.modaps.eosdis.nasa.gov/data/active_fire/noaa-20-viirs-c2/csv/J1_VIIRS_C2_South_Asia_7d.csv';
const csv = await (await download(url)).text();
const [header, ...lines] = csv.trim().split(/\r?\n/);
if (
  !header.startsWith('latitude,longitude,bright_ti4,scan,track,acq_date,acq_time,satellite,confidence,') ||
  !lines.length
)
  throw Error('Empty or changed FIRMS feed');
const dates = new Set(),
  events = [];
for (const line of lines) {
  const [lat, lon, , , , date, time, satellite, confidence] = line.split(',');
  const hhmm = time.padStart(4, '0');
  const utc = date + 'T' + hhmm.slice(0, 2) + ':' + hhmm.slice(2) + ':00Z';
  const ist = new Date(Date.parse(utc) + 19800000).toISOString().slice(0, 16);
  dates.add(ist.slice(0, 10));
  if (!['nominal', 'high'].includes(confidence)) continue;
  for (const g of grounds) {
    const km = 111.195 * Math.hypot(+lat - g.lat, (+lon - g.lon) * Math.cos((g.lat * Math.PI) / 180));
    if (km <= 25)
      events.push({
        id: g.id,
        ist,
        km: Math.round(km * 10) / 10,
        lat: +lat,
        lon: +lon,
        satellite,
        confidence,
      });
  }
}
const range = [...dates].sort();
const summary = {
  url,
  fetchedAt: new Date().toISOString(),
  from: range[0],
  to: range.at(-1),
  sourceRows: lines.length,
  events,
};
writeFileSync(dir + 'fires.json', JSON.stringify(summary) + '\n');
console.log(summary.from, summary.to, summary.sourceRows, events.length, events.slice(-1));
