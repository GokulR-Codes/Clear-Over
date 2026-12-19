import { INDIA_CITIES, findIndiaCity } from '@cleanair/contracts/india';
import { fetchLocationsForecast } from '@cleanair/forecast/src/provider';
import type { Day } from '@cleanair/forecast';
import { RequestError } from './errors';
import { getForecasts } from './evidence-service';

const CACHE_TTL_MS = 15 * 60_000;
const cache = new Map<string, { expiresAt: number; days: Day[] }>();

export function listIndiaCities() {
  return INDIA_CITIES;
}

export async function getCityForecasts(cityId: string | undefined): Promise<{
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

  const hit = cache.get(city.id);
  if (hit && hit.expiresAt > Date.now()) {
    return { cityId: city.id, source: 'cached-city', days: hit.days };
  }

  const days = await fetchLocationsForecast(city.venues);
  cache.set(city.id, { expiresAt: Date.now() + CACHE_TTL_MS, days });
  return { cityId: city.id, source: 'live-open-meteo', days };
}
