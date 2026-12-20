import { INDIA_CITIES, findIndiaCity } from '@cleanair/contracts/india';
import { fetchLocationsForecast } from '@cleanair/forecast/src/provider';
import { istDate, type Day } from '@cleanair/forecast';
import { store } from './store';
import { epochSeconds } from './time';
import { RequestError } from './errors';
import { getForecasts } from './evidence-service';

const CACHE_TTL_MS = 15 * 60_000;

export function listIndiaCities() {
  return INDIA_CITIES;
}

export async function getCityForecasts(cityId: string | undefined, expected?: string): Promise<{
  cityId: string;
  source: 'live-open-meteo' | 'cached-city' | 'bengaluru-cache';
  days: Day[];
}> {
  if (!cityId) throw new RequestError('VALIDATION', 'Missing city query parameter.');
  const city = findIndiaCity(cityId);
  if (!city) throw new RequestError('NOT_FOUND', 'Unknown Indian city or union territory.');

  if (city.id === 'bengaluru') {
    const days = await getForecasts();
    return { cityId: city.id, source: 'bengaluru-cache', days };
  }

  const key = { PK: 'CITY#' + city.id, SK: 'FORECAST' };
  const hit = await store.get(key.PK, key.SK);
  if (hit?.days && (
    hit.days[0]?.fetchedAt === expected && expected !== undefined ||
    (hit.version ?? 0) + CACHE_TTL_MS > Date.now() && hit.days[0]?.date === istDate()
  )) {
    return { cityId: city.id, source: 'cached-city', days: hit.days };
  }

  const days = await fetchLocationsForecast(city.venues);
  const version = Date.parse(days[0]!.fetchedAt);
  const updated = await store.putIfVersion({ ...key, days, version, ttl: epochSeconds() + 86400 }, hit?.version ?? null);
  const stored = updated ? days : (await store.get(key.PK, key.SK))?.days ?? days;
  return { cityId: city.id, source: updated ? 'live-open-meteo' : 'cached-city', days: stored };
}
