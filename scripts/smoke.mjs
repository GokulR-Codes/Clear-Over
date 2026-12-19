import assert from 'node:assert/strict';
const base = new URL(process.argv[2] ?? 'http://127.0.0.1:5173');
async function request(path, body, status = 200) {
  const response = await fetch(
    new URL('/api/v1' + path, base),
    body
      ? {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        }
      : {},
  );
  assert.equal(response.status, status, path);
  assert.match(response.headers.get('content-type') ?? '', /application\/json/);
  return response.json();
}
assert.equal((await request('/health')).ok, true);
const venues = await request('/grounds');
const plan = {
  groundId: 'st-johns',
  date: '2026-11-08',
  startMinute: 1080,
  order: ['warmup', 'running', 'batting', 'fielding'],
  minutes: { warmup: 15, running: 30, batting: 45, fielding: 30 },
};
assert.equal(venues.length, 3);
const defaultInput = { plan: { ...plan, date: '2026-11-21', startMinute: 840 }, mode: 'quick' };
assert.equal((await request('/simulate', defaultInput)).totalUg, 340.3);
const latest = await request('/simulate', {
  ...defaultInput,
  plan: { ...defaultInput.plan, startMinute: 1320 },
});
assert.equal(latest.endMinute, 1440);
await request('/simulate', { ...defaultInput, plan: { ...defaultInput.plan, startMinute: 1325 } }, 400);
const input = { plan, mode: 'hourly' };
const forecasts = await request('/forecasts');
assert.equal(forecasts.length, 3);
for (const g of venues) {
  for (const day of forecasts) {
    const series = await request('/grounds/' + g.id + '/series?date=' + day.date);
    assert.equal(series.evidence.sourceKind, 'cams');
    assert.equal(series.evidence.stationName, null);
    assert.equal(series.points.length, 25);
  }
  const history = await request('/grounds/' + g.id + '/series?date=' + plan.date);
  assert.equal(history.evidence.sourceKind, 'openaq');
  assert.equal(history.points.length, 25);
  const band = await request('/grounds/' + g.id + '/forecast?date=2026-11-21');
  assert.equal(band.p50.length, 25);
}
assert.equal((await request('/simulate', { ...input, mode: 'quick' })).totalUg, 260);
assert.equal((await request('/simulate', input)).totalUg, 589.3);
assert.equal((await request('/compare', input)).lowestStartMinute, 840);
assert.match((await request('/brief', input)).headline, /589\.3/);
assert.deepEqual(
  (await request('/optimize', { plan, objective: 'order-and-start', keepWarmupFirst: true })).recommendedPlan
    .minutes,
  plan.minutes,
);
const saved = await request('/plans', input, 201);
assert.equal(saved.totalUgAtSave, 589.3);
assert.deepEqual(await request('/plans/' + saved.id), saved);
const page = await fetch(new URL('/p/' + saved.id, base));
assert.equal(page.status, 200);
assert.match(page.headers.get('content-type') ?? '', /text\/html/);
assert.match(await page.text(), /id="root"/);
for (const path of ['/nope', '/grounds/st-johns/series?date=2020-01-01']) {
  assert.equal((await request(path, undefined, 404)).error.code, 'NOT_FOUND');
}
console.log(
  'Smoke passed · ' +
    venues.length +
    ' venues, recorded and forecast series, LightGBM, compare, optimize, brief, saved plan and SPA routing.',
);
