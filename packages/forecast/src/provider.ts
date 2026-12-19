import grounds from '../data/grounds.json';
import { istDate, nextDate, validateSite, type Day } from './types';

const weatherFields = [
  'temperature_2m',
  'relative_humidity_2m',
  'surface_pressure',
  'rain',
  'wind_speed_10m',
  'wind_direction_10m',
  'boundary_layer_height',
];
interface Hourly {
  latitude: number;
  longitude: number;
  utc_offset_seconds: number;
  hourly_units: Record<string, string>;
  hourly: Record<string, number[]> & { time: string[] };
}

export interface GeoPoint {
  id: string;
  lat: number;
  lon: number;
}

// Multi-coordinate requests keep the request budget constant as venues are added.
export async function fetchLocationsForecast(
  locations: readonly GeoPoint[],
  request = fetch,
  start = istDate(),
): Promise<Day[]> {
  async function read(base: string, fields: string[], extra: Record<string, string> = {}): Promise<Hourly[]> {
    const params = new URLSearchParams({
      latitude: locations.map((g) => g.lat).join(','),
      longitude: locations.map((g) => g.lon).join(','),
      timezone: 'Asia/Kolkata',
      start_date: start,
      end_date: nextDate(nextDate(nextDate(start))),
      hourly: fields.join(','),
      ...extra,
    });
    const res = await request(base + '?' + params, { signal: AbortSignal.timeout(7000) });
    if (!res.ok) throw Error('Open-Meteo returned ' + res.status);
    const data = (await res.json()) as Hourly[] | Hourly;
    const list = Array.isArray(data) ? data : [data];
    if (list.length !== locations.length || list.some((d) => d.utc_offset_seconds !== 19800))
      throw Error('Grid mismatch');
    return list;
  }
  const [air, weather] = await Promise.all([
    read('https://air-quality-api.open-meteo.com/v1/air-quality', ['pm2_5'], { domains: 'cams_global' }),
    read('https://api.open-meteo.com/v1/forecast', weatherFields),
  ]);
  const fetchedAt = new Date().toISOString();
  return [start, nextDate(start), nextDate(nextDate(start))].map((date, d) => {
    const day: Day = { date, kind: 'forecast', fetchedAt, sites: {} };
    locations.forEach(({ id, lat, lon }, i) => {
      const a = air[i]!,
        w = weather[i]!;
      if (
        !/^[µμ]g\/m³$/.test(a.hourly_units.pm2_5 ?? '') ||
        weatherFields.some((f, j) => w.hourly_units[f] !== ['°C', '%', 'hPa', 'mm', 'km/h', '°', 'm'][j]) ||
        [a, w].some((x) => !(Math.hypot(x.latitude - lat, x.longitude - lon) < 0.75))
      )
        throw Error('Unexpected units or coordinates');
      const offset = d * 24;
      const site = {
        grid: [a.latitude, a.longitude],
        pm25: a.hourly.pm2_5!.slice(offset, offset + 25),
        weather: Array.from({ length: 25 }, (_, h) => {
          const t = (h === 24 ? nextDate(date) : date) + 'T' + String(h % 24).padStart(2, '0') + ':00';
          if (a.hourly.time[offset + h] !== t || w.hourly.time[offset + h] !== t)
            throw Error('Missing IST hour ' + t);
          return weatherFields.map((f) => w.hourly[f]![offset + h]!);
        }),
      };
      validateSite(site);
      day.sites[id] = site;
    });
    return day;
  });
}

export async function fetchForecast(request = fetch, start = istDate()): Promise<Day[]> {
  return fetchLocationsForecast(grounds, request, start);
}
