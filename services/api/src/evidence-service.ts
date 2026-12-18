import type { Alert } from '@cleanair/contracts';
import { seriesFor, snapshots, type Day } from '@cleanair/forecast';
import { RequestError } from './errors';
import { store } from './store';
import { epochSeconds } from './time';

export const cacheKey = { PK: 'CITY#bengaluru', SK: 'FORECAST' };
const bundled = Object.values(snapshots).filter((day) => day.kind === 'forecast');
export async function getForecasts(): Promise<Day[]> {
  const cached = await store.get(cacheKey.PK, cacheKey.SK);
  return cached?.days ?? bundled;
}
export async function getDay(date: string): Promise<Day> {
  if (snapshots[date]?.kind === 'recorded') return snapshots[date]!;
  const day = (await getForecasts()).find((d) => d.date === date) ?? snapshots[date];
  if (!day) throw new RequestError('NOT_FOUND', 'No complete data for this date.');
  return day;
}
export async function getSeries(id: string, date: string) {
  return seriesFor(id, await getDay(date));
}

export async function persistAlerts(alerts: Alert[], date: string) {
  for (const alert of alerts) {
    await store.put(
      {
        PK: 'GROUND#' + alert.groundId,
        SK: 'ALERT#' + date + '#' + alert.createdAt + '#' + alert.id,
        ttl: epochSeconds() + 7 * 86400,
        alert,
      },
      { ifNotExists: true },
    );
  }
}
export async function listAlerts(id: string, date?: string) {
  const rows = await store.queryPrefix('GROUND#' + id, 'ALERT#' + (date ? date + '#' : ''), {
    limit: 20,
    desc: true,
  });
  return rows.flatMap((row) => row.alert ?? []);
}
