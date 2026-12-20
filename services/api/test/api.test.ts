import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Brief } from '@cleanair/contracts';
import { guardRewrite, makeBrief } from '../src/brief';
import { grounds, latestRecorded, nextDate, snapshots, seriesFor } from '@cleanair/forecast';
import { fetchForecast } from '@cleanair/forecast/src/provider';
import { buildBrief, defaultPlan, simulate } from '../src/engine';
import { getSeries, getForecasts, cacheKey } from '../src/evidence-service';
import { handler, type HttpEvent } from '../src/handler';
import { savePlan } from '../src/plans';
import { refresh } from '../src/refresh';
import { MemoryStore, store } from '../src/store';
import { epochSeconds, nowIST, todayIST } from '../src/time';

const groundId = grounds[0]!.id,
  date = latestRecorded;
const plan = defaultPlan(groundId, date);
const request = { plan, mode: 'quick' as const };
const seriesPath = '/grounds/' + groundId + '/series?date=' + date;
const alertsPath = '/alerts?groundId=' + groundId;
async function call(
  path: string,
  payload?: unknown,
  options: Partial<HttpEvent> = {},
  method = payload ? 'POST' : 'GET',
) {
  const url = new URL('https://local/api/v1' + path);
  const response = await handler({
    version: '2.0',
    rawPath: url.pathname,
    queryStringParameters: Object.fromEntries(url.searchParams),
    requestContext: { requestId: 'test', http: { method } },
    headers: {},
    isBase64Encoded: false,
    body: JSON.stringify(payload),
    ...options,
  });
  return { ...response, data: response.body ? JSON.parse(response.body) : null };
}
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe('HTTP API v2', () => {
  it('validates catalogue membership and abstains without a current monitor snapshot', async () => {
    const path = '/india/compare?city=new-delhi&a=del-kotla&date=2026-12-20&start=360&b=';
    expect((await call(path + 'st-johns')).statusCode).toBe(400);
    expect((await call(path + 'del-kotla')).statusCode).toBe(400);
    expect((await call(path + 'del-palam')).data.decision).toBe('INDETERMINATE');
  });
  it('serves JSON at the versioned routes and uses IST across midnight', async () => {
    expect(store).toBeInstanceOf(MemoryStore);
    expect(nowIST(Date.UTC(2026, 11, 31, 18, 30))).toBe('2027-01-01T00:00:00.000+05:30');
    expect(await call('/health')).toMatchObject({
      statusCode: 200,
      data: { ok: true, contract: '1.0.0' },
      headers: {
        'content-type': 'application/json; charset=utf-8',
        'cache-control': 'no-store',
        'x-content-type-options': 'nosniff',
      },
    });
    expect((await call('/grounds')).data).toEqual(grounds);
    expect((await call(seriesPath)).data.points).toHaveLength(25);
  });

  it('returns JSON 404 for missing routes, wrong methods and wrong prefixes, 204 for OPTIONS', async () => {
    for (const response of [
      await call('/nope'),
      await call('/simulate'),
      await call('/health', {}),
      await call('/health', undefined, { rawPath: '/health' }),
    ]) {
      expect(response).toMatchObject({ statusCode: 404, data: { error: { code: 'NOT_FOUND' } } });
    }
    expect(await call('/plans', undefined, {}, 'OPTIONS')).toMatchObject({ statusCode: 204, body: '' });
  });

  it('accepts base64 JSON and connects compare, optimize and brief', async () => {
    const body = Buffer.from(JSON.stringify(request)).toString('base64');
    expect(
      await call(
        '/simulate',
        {},
        { body, isBase64Encoded: true, headers: { 'Content-Type': 'application/json; charset=utf-8' } },
      ),
    ).toMatchObject({ statusCode: 200, data: request });
    expect((await call('/compare', request)).data.windows).toHaveLength(4);
    expect(
      (await call('/optimize', { plan, objective: 'order', keepWarmupFirst: true })).data.recommendedPlan
        .minutes,
    ).toEqual(plan.minutes);
    expect((await call('/brief', request)).data.generatedBy).toBe('template');
  });

  it('rejects malformed, empty, non-JSON and oversized bodies before dispatch', async () => {
    for (const opts of [
      { body: '' },
      { body: '{' },
      { headers: { 'content-type': 'text/plain' } },
      { body: 'hello%%', isBase64Encoded: true },
      { body: 'é'.repeat(8200) },
      { body: Buffer.alloc(16385).toString('base64'), isBase64Encoded: true },
    ]) {
      expect(await call('/simulate', request, opts)).toMatchObject({
        statusCode: 400,
        data: { error: { code: 'VALIDATION' } },
      });
    }
  });

  it('rejects bad plans, dates, IDs, midnight overflow, bad search windows and excessive issues', async () => {
    for (const change of [
      { startMinute: 1435 },
      { date: '2026-02-30' },
      { minutes: {} },
      { order: ['warmup', 'warmup', 'running', 'batting'] },
    ]) {
      expect((await call('/simulate', { ...request, plan: { ...plan, ...change } })).statusCode).toBe(400);
    }
    expect((await call('/compare', { ...request, startMinutes: [1435] })).statusCode).toBe(400);
    const err = (await call('/compare', { ...request, startMinutes: Array(40).fill(-1) })).data.error;
    expect(err.details).toHaveLength(10);
    expect(Object.keys(err.details[0]).sort()).toEqual(['message', 'path']);
    expect((await call('/grounds/nope/series?date=' + date)).statusCode).toBe(404);
    const spy = vi.spyOn(store, 'get');
    expect((await call('/plans/bad')).statusCode).toBe(400);
    expect(spy).not.toHaveBeenCalled();
  });

  it('disables fabricated events and never leaks internal errors', async () => {
    expect((await call('/demo/event', {})).statusCode).toBe(404);
    expect((await call('/demo/reset', {})).statusCode).toBe(404);
    const log = vi.spyOn(console, 'info').mockImplementation(() => {});
    vi.spyOn(store, 'put').mockRejectedValueOnce(new Error('private failure'));
    const result = await call('/plans', { ...request, label: 'private label' });
    expect(result).toMatchObject({ statusCode: 500, data: { error: { code: 'INTERNAL' } } });
    expect(result.body + JSON.stringify(log.mock.calls)).not.toContain('private');
  });
});

describe('plans and evidence', () => {
  it('computes totals on save, trims the label, expires plans and returns the exact payload', async () => {
    const saved = await call('/plans', { ...request, label: '  Nets  ' });
    expect(saved).toMatchObject({
      statusCode: 201,
      data: {
        ...request,
        label: 'Nets',
        id: expect.stringMatching(/^[a-zA-Z0-9]{10}$/),
        createdAt: expect.stringMatching(/\+05:30$/),
        totalUgAtSave: (await call('/simulate', request)).data.totalUg,
      },
    });
    const path = '/plans/' + saved.data.id;
    expect((await call(path)).data).toEqual(saved.data);
    const row = (await store.get('PLAN#' + saved.data.id, 'PLAN'))!;
    expect(row.ttl! - epochSeconds()).toBeGreaterThan(90 * 86400 - 5);
    await store.put({ ...row, ttl: epochSeconds() });
    expect((await call(path)).statusCode).toBe(404);
  });

  it('retries a duplicate ID without changing the existing plan', async () => {
    const first = await savePlan(request);
    const ids = vi.fn().mockReturnValueOnce(first.id).mockReturnValue('aB1234cdEF');
    expect((await savePlan({ ...request, label: 'new' }, ids)).id).toBe('aB1234cdEF');
    expect((await call('/plans/' + first.id)).data).toEqual(first);
  });

  it('does not invent missing days or provide a band without model inputs', async () => {
    expect((await call('/grounds/' + groundId + '/series?date=2020-01-01')).statusCode).toBe(404);
    expect((await call('/grounds/' + groundId + '/forecast?date=' + date)).data.p50).toHaveLength(25);
    const forecasts = (await call('/forecasts')).data;
    expect((await call('/grounds/' + groundId + '/forecast?date=' + forecasts[0].date)).statusCode).toBe(404);
    expect((await call(alertsPath)).data).toEqual([]);
  });
  it('retains complete forecasts on failed, duplicate and incomplete refreshes', async () => {
    const days = await getForecasts();
    expect(await refresh(async () => days)).toBe(true);
    expect(await refresh(async () => days)).toBe(false);
    expect(await refresh(async () => days.slice(1))).toBe(false);
    expect(
      await refresh(async () => {
        throw Error('unreachable');
      }),
    ).toBe(false);
    expect(await getForecasts()).toEqual(days);
    const row = await store.get(cacheKey.PK, cacheKey.SK);
    expect(row!.ttl!).toBeGreaterThan(epochSeconds() + 6 * 86400);
    expect((await getSeries(groundId, days[0]!.date)).evidence.sourceKind).toBe('cams');
  });
  it('persists exact data and rejects saving a superseded snapshot', async () => {
    const saved = await savePlan(request);
    expect(saved.day).toEqual(snapshots[date]);
    expect((await call('/plans?fetchedAt=old', request)).statusCode).toBe(400);
  });
  it('conditionally updates one complete revision at a time', async () => {
    const key = { PK: 'guard', SK: 'test' };
    expect(await store.putIfVersion({ ...key, version: 1 }, null)).toBe(true);
    expect(await store.putIfVersion({ ...key, version: 2 }, null)).toBe(false);
    expect(await store.putIfVersion({ ...key, version: 2 }, 1)).toBe(true);
    expect(await store.putIfVersion({ ...key, version: 3 }, 1)).toBe(false);
  });
});

describe('brief', () => {
  const template: Brief = {
    headline: 'Plan for 2 PM',
    bullets: ['Estimate 260.0 µg'],
    caveat: 'Estimated exposure.',
    generatedBy: 'template',
  };
  const rewrite = { headline: 'Try 2 PM', bullets: template.bullets, caveat: template.caveat };
  it('falls back on a Bedrock failure', async () => {
    vi.stubEnv('BEDROCK_MODEL_ID', 'test');
    const result = simulate(plan, seriesFor(groundId, snapshots[date]!), 'quick');
    expect(
      await makeBrief(result, async () => {
        throw new Error('timeout');
      }),
    ).toEqual(buildBrief(result));
  });
  it('rejects missing or additional numbers, forbidden words, modified caveats and malformed output', () => {
    for (const change of [
      { headline: 'Try the afternoon' },
      { headline: 'Try 2 PM or 3 PM' },
      { headline: '2 PM is SAFE' },
      { headline: 'Healthy at 2 PM' },
      { caveat: '' },
    ]) {
      expect(guardRewrite(template, JSON.stringify({ ...rewrite, ...change }))).toBe(template);
    }
    expect(guardRewrite(template, 'invalid')).toBe(template);
  });
  it('allows a valid rewrite', () => {
    expect(guardRewrite(template, JSON.stringify(rewrite))).toEqual({ ...rewrite, generatedBy: 'bedrock' });
  });
  it('accepts the real engine disclaimer while still rejecting claims in rewritten text', () => {
    const original = buildBrief(simulate(plan, seriesFor(groundId, snapshots[date]!), 'quick'));
    const draft = {
      headline: original.headline.replace("you'd inhale", 'you would inhale'),
      bullets: original.bullets,
      caveat: original.caveat,
    };
    expect(guardRewrite(original, JSON.stringify(draft))).toEqual({ ...draft, generatedBy: 'bedrock' });
    expect(guardRewrite(original, JSON.stringify({ ...draft, headline: draft.headline + ' Safe.' }))).toBe(
      original,
    );
  });

  it('handles refresh live fetch, network failure, invalid upstream, timeout, preservation, and recovery', async () => {
    const start = '2026-12-20';
    const times: string[] = [];
    let d = start;
    for (let dayIdx = 0; dayIdx < 4; dayIdx++) {
      for (let h = 0; h < 24; h++) {
        times.push(d + 'T' + String(h).padStart(2, '0') + ':00');
      }
      d = nextDate(d);
    }
    const buildFetch = (pmValue: number) =>
      vi.fn(async (url: string | URL | Request) => {
        const isAir = String(url).includes('air-quality');
        const body = grounds.map((g) => ({
          latitude: g.lat,
          longitude: g.lon,
          utc_offset_seconds: 19800,
          hourly_units: isAir
            ? { pm2_5: 'µg/m³' }
            : {
                temperature_2m: '°C',
                relative_humidity_2m: '%',
                surface_pressure: 'hPa',
                rain: 'mm',
                wind_speed_10m: 'km/h',
                wind_direction_10m: '°',
                boundary_layer_height: 'm',
              },
          hourly: isAir
            ? { time: times, pm2_5: times.map(() => pmValue) }
            : {
                time: times,
                temperature_2m: times.map(() => 24),
                relative_humidity_2m: times.map(() => 60),
                surface_pressure: times.map(() => 1012),
                rain: times.map(() => 0),
                wind_speed_10m: times.map(() => 8),
                wind_direction_10m: times.map(() => 90),
                boundary_layer_height: times.map(() => 500),
              },
        }));
        return new Response(JSON.stringify(body), { status: 200 });
      }) as typeof fetch;

    // 1. Successful refresh stores valid V1 forecast
    vi.useFakeTimers();
    vi.setSystemTime(Date.parse('2026-12-20T01:00:00Z'));
    expect(await refresh(() => fetchForecast(buildFetch(22), start))).toBe(true);
    const v1 = await getForecasts();
    expect(v1[0]!.sites[groundId]!.pm25[0]).toBe(22);

    // 2. Network error preserves V1
    expect(await refresh(() => fetchForecast(vi.fn().mockRejectedValue(new Error('ECONNREFUSED')) as typeof fetch, start))).toBe(false);
    // 3. Timeout preserves V1
    const timeoutErr = Object.assign(new Error('timed out'), { name: 'TimeoutError' });
    expect(await refresh(() => fetchForecast(vi.fn().mockRejectedValue(timeoutErr) as typeof fetch, start))).toBe(false);
    // 4. Invalid upstream unit/grid response preserves V1
    expect(await refresh(() => fetchForecast(vi.fn().mockResolvedValue(new Response('{"bad":true}', { status: 200 })) as typeof fetch, start))).toBe(false);
    expect(await refresh(() => fetchForecast(vi.fn().mockResolvedValue(new Response(null, { status: 503 })) as typeof fetch, start))).toBe(false);
    expect(await getForecasts()).toEqual(v1);

    // 5. Subsequent recovery refresh updates cleanly to V2
    vi.setSystemTime(Date.parse('2026-12-20T02:00:00Z'));
    expect(await refresh(() => fetchForecast(buildFetch(35), start))).toBe(true);
    const v2 = await getForecasts();
    expect(v2[0]!.sites[groundId]!.pm25[0]).toBe(35);
    vi.useRealTimers();
  });

  it('saves and reopens the selected non-Bengaluru ground with its exact snapshot', async () => {
    const source = Object.values(snapshots).find((day) => day.kind === 'forecast')!;
    const fetchedAt = new Date(Date.now() - 20 * 60_000).toISOString();
    const day = { ...source, fetchedAt, sites: { 'del-palam': source.sites[groundId]! } };
    const key = { PK: 'CITY#new-delhi', SK: 'FORECAST' };
    await store.put({ ...key, days: [day], version: Date.parse(fetchedAt) });
    try {
      const plan = { ...defaultPlan('del-palam', day.date), startMinute: 375 };
      const saved = await call('/plans?fetchedAt=' + encodeURIComponent(fetchedAt), { plan, mode: 'hourly' });
      expect(saved.statusCode).toBe(201);
      const reopened = await call('/plans/' + saved.data.id);
      expect(reopened.data.plan).toEqual(plan);
      expect(reopened.data.day).toEqual(day);
      expect(reopened.data.totalUgAtSave).toBe(simulate(plan, seriesFor(plan.groundId, day), 'hourly').totalUg);
    } finally {
      await store.delete(key.PK, key.SK);
    }
  });

  it('serves the pan-India city/UT list and validates /api/v1/india/forecasts requests', async () => {
    const cities = await call('/india/cities');
    expect(cities.statusCode).toBe(200);
    const list = cities.data as { id: string; region: string }[];
    expect(list.some((c) => c.id === 'new-delhi')).toBe(true);
    expect(list.some((c) => c.id === 'leh')).toBe(true);

    const blr = await call('/india/forecasts?city=bengaluru');
    expect(blr.statusCode).toBe(200);
    expect(blr.data.source).toBe('bengaluru-cache');

    const missing = await call('/india/forecasts');
    expect(missing.statusCode).toBe(400);

    const unknown = await call('/india/forecasts?city=atlantis');
    expect(unknown.statusCode).toBe(404);
  });
});
