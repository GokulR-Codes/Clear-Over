import type { ConcentrationSeries, Ground } from '@cleanair/contracts';
import rawGrounds from '../data/grounds.json';
import observed from '../data/history.json';
import forecast from '../data/forecast.json';
import { istStamp, validateSite, type Day } from './types';

import fireData from '../data/fires.json';
export const fires = fireData as {
  from: string;
  to: string;
  events: { id: string; ist: string; km: number; confidence: string }[];
};
export * from './types';
export const grounds = rawGrounds as unknown as (Ground & {
  station: { name: string; id: string; lat: number; lon: number };
  km: number;
  way: number;
  road: string;
})[];
export const snapshots: Record<string, Day> = {
  ...(observed as Record<string, Day>),
  ...Object.fromEntries(forecast.map((d) => [d.date, d as Day])),
};
export const latestRecorded = Object.keys(observed).sort().at(-1)!;

export function rise(pm: number[]) {
  const matches = [6, 10, 14, 18]
    .map((start) => {
      const end = pm[start + 1]! >= pm[start + 2]! ? start + 1 : start + 2;
      const from = pm[start]!,
        to = pm[end]!;
      return { start, end, from, to, delta: to - from };
    })
    .filter((r) => r.from > 0 && r.delta + 1e-9 >= 15 && r.delta + 1e-9 >= r.from * 0.3);
  return matches.sort((a, b) => b.delta - a.delta)[0];
}

export function seriesFor(id: string, day: Day): ConcentrationSeries {
  const g = grounds.find((v) => v.id === id);
  const site = day.sites[id];
  if (!site || (!g && day.kind === 'recorded')) throw Error('No data for this ground and day');
  validateSite(site);
  const recorded = day.kind === 'recorded';
  const event = recorded && rise(site.pm25);
  const notes = recorded
    ? [
        'Hourly means by IST timestamp, with ' +
          Math.min(...site.counts!) +
          '–' +
          Math.max(...site.counts!) +
          ' readings per hour. Each point represents the hour starting at its label.',
        'OpenAQ location ' +
          g!.station.id +
          '. Distance is from the mapped ground centre. Quality refers to a historical proxy.',
      ]
    : [
        'CAMS Global via Open-Meteo · grid ' +
          (site.grid?.map((x) => x.toFixed(2)).join(', ') ?? 'unavailable') +
          '. Nearby grounds can share the same grid value.',
        'All hours use model output, including earlier hours on this date.',
      ];
  if (event)
    notes.push(
      'Recorded rise of ' +
        event.delta.toFixed(1) +
        ' µg/m³ from ' +
        event.start +
        ':00 to ' +
        event.end +
        ':00 IST. Cause unverified.',
    );
  return {
    groundId: id,
    date: day.date,
    points: site.pm25.map((pm25, h) => ({ minute: h * 60, pm25 })),
    evidence: {
      sourceKind: recorded ? 'openaq' : 'cams',
      source: recorded
        ? 'CPCB / KSPCB via OpenAQ · recorded hourly PM2.5'
        : 'CAMS Global via Open-Meteo · regional PM2.5 forecast',
      quality: recorded ? (g!.km <= 3 ? 'sensor-near' : g!.km <= 15 ? 'sensor-far' : 'unknown') : 'unknown',
      stationName: recorded ? g!.station.name : null,
      stationDistanceKm: recorded ? g!.km : null,
      observedAt: recorded ? site.observedAt! : null,
      fetchedAt: istStamp(day.fetchedAt),
      version: Date.parse(day.fetchedAt),
      missing: ['No on-site PM2.5 monitor', 'Local traffic and smoke may differ from the estimate'],
      notes,
    },
  };
}
