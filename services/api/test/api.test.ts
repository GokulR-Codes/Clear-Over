import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Brief } from '@cleanair/contracts';
import { guardRewrite, makeBrief } from '../src/brief';
import { grounds, latestRecorded, snapshots, seriesFor } from '@cleanair/forecast';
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
  vi.unstubAllEnvs();
});

describe('HTTP API v2', () => {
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
});
