import { grounds, seriesFor, type Day } from '@cleanair/forecast';
import { fetchForecast } from '@cleanair/forecast/src/provider';
import { defaultPlan, evaluateAlerts } from './engine';
import { cacheKey, persistAlerts } from './evidence-service';
import { store } from './store';
import { epochSeconds } from './time';

export async function refresh(load: () => Promise<Day[]> = fetchForecast) {
  try {
    const prev = await store.get(cacheKey.PK, cacheKey.SK);
    const days = await load();
    if (days.length !== 3 || new Set(days.map((d) => d.date)).size !== 3) throw Error('Missing day');
    const version = Date.parse(days[0]!.fetchedAt);
    if (!Number.isFinite(version) || version <= (prev?.version ?? 0)) return false;
    const changes = [];
    for (const day of days) {
      if (day.kind !== 'forecast' || Date.parse(day.fetchedAt) !== version)
        throw Error('Invalid forecast revision');
      const before = prev?.days?.find((d) => d.date === day.date);
      for (const g of grounds) {
        const series = seriesFor(g.id, day);
        if (!before) continue;
        const plan = defaultPlan(g.id, day.date);
        const alerts = evaluateAlerts({ plan, series: seriesFor(g.id, before) }, { plan, series });
        for (const alert of alerts)
          alert.title = 'Updated ' + day.date + ' forecast for ' + g.name + ' · default plan';
        changes.push({ alerts, date: day.date });
      }
    }
    const ok = await store.putIfVersion(
      { ...cacheKey, days, version, ttl: epochSeconds() + 7 * 86400 },
      prev?.version ?? null,
    );
    if (!ok) return false;
    for (const { alerts, date } of changes) await persistAlerts(alerts, date);
    return true;
  } catch {
    console.warn('Forecast refresh failed. Retaining the last complete snapshot.');
    return false;
  }
}
export const handler = () => refresh();
