import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { findIndiaCity, type GroundComparison, type GroundEstimate } from '@cleanair/contracts/india';
import { RequestError } from './errors';
import { store } from './store';
import { dateSchema } from './validation';

type Snapshot = {
  city: string;
  at: string;
  venues: GroundEstimate['monitor'][];
  threshold: number;
  model: string;
  wrapper: string;
  series: {
    at: string;
    points: Omit<GroundEstimate, 'monitor'>[];
    pairs: Record<string, { p_a_cleaner: number }>;
  }[];
};

async function snapshot(city: string): Promise<Snapshot | null> {
  if (process.env.STORE === 'local') {
    const root = process.env.AIR_CACHE ?? resolve(process.cwd(), '../../.cache/india');
    try {
      return JSON.parse(await readFile(resolve(root, 'snapshots', city + '.json'), 'utf8'));
    } catch {
      return null;
    }
  }
  const item = await store.get('CITY#' + city, 'NOW');
  return item?.payload ? JSON.parse(item.payload) : null;
}

export async function compareGrounds(query: Record<string, string | undefined> = {}): Promise<GroundComparison> {
  const { city, a, b, date, start } = query;
  const locations = findIndiaCity(city ?? '');
  const minute = Number(start);
  if (!locations || !a || !b || a === b || ![a, b].every(id => locations.venues.some(v => v.id === id)) ||
      !start || !Number.isInteger(minute) || minute < 0 || minute >= 1440)
    throw new RequestError('VALIDATION', 'Select two different grounds in one city and a valid start minute.');
  const t = Date.parse(dateSchema.parse(date) + 'T00:00:00+05:30') + Math.ceil(minute / 60) * 3600000;
  const data = await snapshot(locations.id);
  const unavailable = (reason: string): GroundComparison => ({ decision: 'INDETERMINATE', reason });
  if (!data || data.city !== city || !Number.isFinite(Date.parse(data.at)) ||
      Math.abs(Date.now() - Date.parse(data.at)) > 3600000)
    return unavailable('No recent monitor snapshot for this area.');
  const [i, j] = [a, b].map(id => data.venues.findIndex(v => v.id === id)) as [number, number];
  if (i < 0 || j < 0) return unavailable('A ground is outside monitor range.');
  const offset = data.series.findIndex(r => Date.parse(r.at) === t);
  if (offset < 0 || t < Date.parse(data.at) || offset + 24 > data.series.length)
    return unavailable('Choose a future hour with 24 hours of forecast coverage.');
  const first = data.series[offset]!;
  const pair = first.pairs[Math.min(i,j) + '/' + Math.max(i,j)];
  if (!pair || !Number.isFinite(pair.p_a_cleaner)) return unavailable('No joint estimate for these grounds.');
  const p = i < j ? pair.p_a_cleaner : 1 - pair.p_a_cleaner;
  const grounds = [i, j].map(k => ({ ...first.points[k]!, monitor: data.venues[k]! }));
  const curve = data.series.slice(offset, offset + 24).map(row => ({
    at: row.at,
    probabilities: [i, j].map(k => row.points[k]!.p_below),
    warnings: [i, j].map(k => row.points[k]!.calibration_warning),
  }));
  const best = curve.flatMap(r => r.probabilities.map((value, k) => ({
    at: r.at, id: k === 0 ? a : b, probability: value, warning: r.warnings[k],
  }))).filter(v => v.probability >= .8 && !v.warning).sort((x,y) => y.probability - x.probability)[0];
  return {
    decision: grounds.some(g => g.calibration_warning) ? 'INDETERMINATE'
      : p >= .8 ? 'PLAY_GROUND_A' : p <= .2 ? 'PLAY_GROUND_B' : 'INDETERMINATE',
    p_a_cleaner: p, threshold: data.threshold, model: data.model, wrapper: data.wrapper,
    grounds, at: first.at, issued: data.at, curve, best: best ?? null,
  };
}
