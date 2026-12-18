import { existsSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { seasons, next, venues, download } from './settings.mjs';
import { setTimeout as delay } from 'node:timers/promises';

mkdirSync('.cache/context', { recursive: true });
async function fetchOnce(key, url) {
  const path = '.cache/context/' + key + '.json';
  if (existsSync(path)) return JSON.parse(readFileSync(path));
  const r = await download(url, 90000);
  const json = await r.json();
  if (json.remark || json.error) throw Error(json.remark || json.reason);
  writeFileSync(path, JSON.stringify({ url, fetchedAt: new Date().toISOString(), data: json }));
  console.log(key, json.elements?.length ?? json.hourly.time.length);
  return { data: json };
}

const overpass = (query) =>
  'https://overpass-api.de/api/interpreter?data=' + encodeURIComponent('[out:json][timeout:60];' + query);
const { data: pitches } = await fetchOnce(
  'pitches',
  overpass('way(id:' + venues.map((v) => v.way).join(',') + ');out center;'),
);
const selected = venues.map((v) => ({ ...v, ...pitches.elements.find((p) => p.id === v.way).center }));
async function maps() {
  const query = selected
    .map(
      ({ lat, lon }) =>
        'way(around:850,' +
        lat +
        ',' +
        lon +
        ')["highway"~"^(primary|secondary|tertiary|trunk|motorway)$"]["name"];' +
        'way(around:850,' +
        lat +
        ',' +
        lon +
        ')["landuse"~"^(construction|industrial|quarry)$"];',
    )
    .join('');
  await delay(1800);
  await fetchOnce('context', overpass('(' + query + ');out geom;'));
}
async function weather() {
  for (const { id, lat, lon } of selected) {
    for (const [start, end] of seasons) {
      const params = new URLSearchParams({
        latitude: lat,
        longitude: lon,
        timezone: 'Asia/Kolkata',
        start_date: start,
        end_date: next(end),
        hourly:
          'temperature_2m,relative_humidity_2m,surface_pressure,rain,wind_speed_10m,wind_direction_10m,boundary_layer_height',
      });
      await fetchOnce(id + '-' + start, 'https://archive-api.open-meteo.com/v1/archive?' + params);
      await delay(500);
    }
  }
}
await Promise.all([maps(), weather()]);
