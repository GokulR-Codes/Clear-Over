import { readFileSync, readdirSync, mkdirSync, writeFileSync, statSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { seasons, venues, next } from './settings.mjs';

const output = 'packages/forecast/data/';
mkdirSync(output, { recursive: true });
mkdirSync('ml/data', { recursive: true });
const context = (key) => JSON.parse(readFileSync('.cache/context/' + key + '.json'));
const pitches = context('pitches');
const surroundings = context('context');
const write = (name, obj) => writeFileSync(output + name + '.json', JSON.stringify(obj) + '\n');
const round = (n) => Math.round(n * 1000) / 1000;
const hours = Array.from({ length: 25 }, (_, i) => i);
const timeAt = (date, h) => (h === 24 ? next(date) : date) + 'T' + String(h % 24).padStart(2, '0') + ':00';
const hash = createHash('sha256');
const rows = ['ground,time,pm25,samples,temp,rh,pressure,rain,speed,direction,blh'];
const history = {},
  stations = {},
  rejected = {},
  all = {};
let fetchedAt = 0;
const files = readdirSync('.cache/openaq')
  .filter((f) => f.endsWith('.csv.gz'))
  .sort();

for (const { id, station } of venues) {
  const samples = new Map(),
    invalid = new Set(),
    wx = new Map();
  for (const file of files.filter((f) => f.startsWith('location-' + station + '-'))) {
    const path = '.cache/openaq/' + file;
    const csv = gunzipSync(readFileSync(path)).toString();
    hash.update(csv);
    fetchedAt = Math.max(fetchedAt, statSync(path).mtimeMs);
    for (const line of csv.split(/\r?\n/)) {
      if (!line.includes('"pm25"')) continue;
      const values =
        /^(\d+),(\d+),"([^"]+)","([^"]+)","([^"]+)","([^"]+)","pm25","([µμ]g\/m³)","([^"]*)"$/.exec(line);
      if (!values) throw Error('Unexpected PM record ' + line);
      const [, location, sensor, name, at, lat, lon, , raw] = values;
      if (+location !== station || !at.endsWith('+05:30') || !name.includes('Bengaluru'))
        throw Error('Unexpected station or time ' + line);
      const pm = Number(raw);
      if (!raw.trim() || !Number.isFinite(pm) || pm < 0) {
        invalid.add(at.slice(0, 10));
        continue;
      }
      if (samples.has(at) && samples.get(at) !== pm) invalid.add(at.slice(0, 10));
      samples.set(at, pm);
      const meta = { id: location, sensor, name: name.replace(/-\d+$/, ''), lat: +lat, lon: +lon };
      if (stations[id] && (stations[id].lat !== meta.lat || stations[id].lon !== meta.lon))
        throw Error('Station moved');
      stations[id] = meta;
    }
  }
  const buckets = new Map(),
    latest = new Map();
  for (const [at, value] of samples) {
    const time = at.slice(0, 13) + ':00';
    if (!buckets.has(time)) buckets.set(time, []);
    buckets.get(time).push(value);
    if (!latest.has(time) || latest.get(time) < at) latest.set(time, at);
  }
  for (const [start] of seasons) {
    const { data } = context(id + '-' + start);
    if (data.utc_offset_seconds !== 19800) throw Error('Expected IST');
    const w = data.hourly;
    w.time.forEach((t, i) =>
      wx.set(t, [
        w.temperature_2m[i],
        w.relative_humidity_2m[i],
        w.surface_pressure[i],
        w.rain[i],
        w.wind_speed_10m[i],
        w.wind_direction_10m[i],
        w.boundary_layer_height[i],
      ]),
    );
  }
  all[id] = {};
  rejected[id] = { incomplete: 0, invalid: 0, flat: 0, eligible: 0, observations: samples.size };
  for (const [start, end] of seasons) {
    for (let date = start; date <= end; date = next(date)) {
      const times = hours.map((h) => timeAt(date, h));
      const counts = times.map((t) => buckets.get(t)?.length ?? 0);
      const pm25 = times.map((t, h) =>
        counts[h] ? round(buckets.get(t).reduce((a, b) => a + b, 0) / counts[h]) : null,
      );
      const weather = times.map((t) => wx.get(t));
      const flat = pm25.some(
        (p, i) => p !== null && i >= 5 && pm25.slice(i - 5, i + 1).every((x) => x === p),
      );
      const bad = invalid.has(date);
      if (!flat && !bad)
        for (const h of hours.slice(0, 24)) {
          if (counts[h] && weather[h]?.every(Number.isFinite))
            rows.push([id, times[h], pm25[h], counts[h], ...weather[h]].join(','));
        }
      if (bad || invalid.has(next(date))) {
        rejected[id].invalid++;
        continue;
      }
      if (flat) {
        rejected[id].flat++;
        continue;
      }
      if (counts.includes(0) || weather.some((w) => !w?.every(Number.isFinite))) {
        rejected[id].incomplete++;
        continue;
      }
      rejected[id].eligible++;
      all[id][date] = { pm25, counts, weather, observedAt: latest.get(times[24]) };
    }
  }
}
const common = Object.keys(all[venues[0].id]).filter((date) => venues.every((v) => all[v.id][date]));
if (!common.length) throw Error('No fully covered dates');
for (const date of common)
  history[date] = {
    date,
    kind: 'recorded',
    fetchedAt: new Date(fetchedAt).toISOString(),
    sites: Object.fromEntries(venues.map(({ id }) => [id, all[id][date]])),
  };

const rad = (n) => (n * Math.PI) / 180;
const grounds = venues.map(({ id, way }) => {
  const {
    tags,
    center: { lat, lon },
  } = pitches.data.elements.find((p) => p.id === way);
  const offset = (p) => [(p.lon - lon) * 111.195 * Math.cos(rad(lat)), (lat - p.lat) * 111.195];
  const dist = (p) => Math.hypot(...offset(p));
  const station = stations[id];
  const km = round(dist(station));
  if (km > 5 || Object.values(stations).some((s) => dist(s) < dist(station)))
    throw Error('Review station for ' + id);
  const [x, y] = offset(station);
  const scale = 76 / (Math.max(Math.abs(x), Math.abs(y)) + 1.7);
  const project = (p) => offset(p).map((v, i) => round(50 + (v - [x, y][i] / 2) * scale));
  const point = (p) => ({ x: project(p)[0], y: project(p)[1] });
  const near = surroundings.data.elements
    .flatMap((e) => {
      const points = e.geometry.filter((p) => dist(p) <= 0.85);
      if (!points.length) return [];
      const closest = points.reduce((a, b) => (dist(a) < dist(b) ? a : b));
      return [{ ...e, closest, distance: dist(closest) }];
    })
    .sort((a, b) => a.distance - b.distance);
  const roads = near.filter((e) => e.tags.highway && e.tags.name);
  const nearest = roads[0];
  const sources = [
    nearest,
    ...near.filter((e) => ['industrial', 'construction'].includes(e.tags.landuse)).slice(0, 2),
  ].map((e) => ({
    id: String(e.id),
    label: e.tags.name ?? 'Mapped ' + e.tags.landuse + ' land use',
    kind: e.tags.landuse ?? 'traffic',
    ...point(e.closest),
  }));
  return {
    id,
    way,
    name: tags.name,
    lat,
    lon,
    station,
    km,
    road: nearest.tags.name,
    roadNodeKm: round(nearest.distance),
    description: station.name.split(',')[0] + ' monitor · ' + km.toFixed(1) + ' km',
    map: {
      ground: point({ lat, lon }),
      stations: [{ id: station.id, name: station.name, ...point(station) }],
      roads: roads.map((e) => ({ id: String(e.id), name: e.tags.name, points: e.geometry.map(project) })),
      sources,
      windFromDeg: history[common.at(-1)].sites[id].weather[14][5],
    },
  };
});
write('grounds', grounds);
write('history', history);
writeFileSync('ml/data/hourly.csv', rows.join('\n') + '\n');
writeFileSync('.cache/eligible.json', JSON.stringify(all));
const summary = {
  seasons,
  files: files.length,
  sha256: hash.digest('hex'),
  fetchedAt: new Date(fetchedAt).toISOString(),
  osmAt: surroundings.data.osm3s.timestamp_osm_base,
  stations: rejected,
  sharedDates: common.length,
  trainingHours: rows.length - 1,
};
writeFileSync('docs/coverage.json', JSON.stringify(summary, null, 2) + '\n');
console.log(
  summary,
  common.slice(-8),
  grounds.map((g) => [g.name, g.km, g.road, g.map.roads.length]),
);
