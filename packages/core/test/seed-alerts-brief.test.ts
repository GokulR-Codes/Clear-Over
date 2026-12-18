import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { SeedEvent } from '@cleanair/contracts';
import { buildBrief, defaultPlan, evaluateAlerts, optimize, simulate, EngineError } from '../src/index';
import { applySeedEvent, buildSeedSeries, DEMO_EVENT, listSeedGrounds, SEED_GROUND_IDS } from '../test/seed';
import { A, B, C, seriesFrom } from './helpers';

const DATE = '2026-12-19';
const near = (got: number, want: number, tol = 0.05) => expect(Math.abs(got - want)).toBeLessThanOrEqual(tol);

describe('seed', () => {
  it('series equal the literal §4 arrays; evidence per spec', () => {
    const vals = (id: string) => buildSeedSeries(id, DATE).points.map((p) => p.pm25);
    expect(vals('ground-a')).toEqual(A); expect(vals('ground-b')).toEqual(B); expect(vals('ground-c')).toEqual(C);
    const s = buildSeedSeries('ground-a', DATE, 3);
    expect(s.points).toHaveLength(25); expect(s.points[24]!.minute).toBe(1440);
    expect(s.evidence).toEqual({ quality: 'simulated', sourceKind: 'synthetic', source: 'Synthetic demonstration profile', stationName: null, stationDistanceKm: null, observedAt: null, fetchedAt: `${DATE}T00:00:00+05:30`, version: 3, missing: ['No on-site sensor', 'No wind measurements', 'Not a real measurement — demonstration data only'], notes: [] });
  });
  it('errors: unknown ground NOT_FOUND, bad date VALIDATION', () => {
    expect(() => buildSeedSeries('nope', DATE)).toThrow(expect.objectContaining({ code: 'NOT_FOUND' }));
    expect(() => buildSeedSeries('constructor', DATE)).toThrow(expect.objectContaining({ code: 'NOT_FOUND' }));
    expect(() => buildSeedSeries('ground-a', '19-12-2026')).toThrow(expect.objectContaining({ code: 'VALIDATION' }));
  });
  it('grounds: three, near Bengaluru, map in 0..100, B has SW burning + 225° wind', () => {
    const g = listSeedGrounds();
    expect(g.map((x) => x.id)).toEqual([...SEED_GROUND_IDS]);
    for (const x of g) {
      expect(Math.abs(x.lat - 12.97)).toBeLessThanOrEqual(0.02); expect(Math.abs(x.lon - 77.59)).toBeLessThanOrEqual(0.02);
      const pts = [x.map.ground, ...x.map.stations, ...x.map.sources, ...x.map.roads.flatMap((r) => r.points.map(([px, py]) => ({ x: px, y: py })))];
      for (const p of pts) { expect(p.x).toBeGreaterThanOrEqual(0); expect(p.x).toBeLessThanOrEqual(100); expect(p.y).toBeGreaterThanOrEqual(0); expect(p.y).toBeLessThanOrEqual(100); }
    }
    const b = g[1]!; const burn = b.map.sources.find((s) => s.kind === 'burning')!;
    expect(b.map.windFromDeg).toBe(225); expect(burn.x).toBeLessThan(50); expect(burn.y).toBeGreaterThan(50);
    expect(g[0]!.map.stations[0]!.name).toContain('≈1.2 km');
    g[0]!.name = 'mutated'; expect(listSeedGrounds()[0]!.name).toBe('Campus Cricket Ground A'); // fresh copies
  });
  it('defaultPlan', () => {
    expect(defaultPlan('ground-a', DATE)).toEqual({ groundId: 'ground-a', date: DATE, startMinute: 840, order: ['warmup', 'running', 'batting', 'fielding'], minutes: { warmup: 15, batting: 45, fielding: 30, running: 30 } });
  });
  it('applySeedEvent: immutable, version bump, triangular shape, bounds', () => {
    const s = buildSeedSeries('ground-a', DATE); const snap = JSON.stringify(s);
    const n = applySeedEvent(s, DEMO_EVENT);
    expect(JSON.stringify(s)).toBe(snap);
    expect(n.evidence.version).toBe(2); expect(n.evidence.notes).toEqual(['Waste burning reported upwind']); expect(n.evidence.quality).toBe('simulated');
    const at = (m: number) => n.points[m / 60]!.pm25 - s.points[m / 60]!.pm25;
    near(at(780), 0, 1e-9); near(at(840), 45, 1e-9); near(at(900), 90, 1e-9); near(at(960), 45, 1e-9); near(at(1020), 0, 1e-9); near(at(720), 0, 1e-9);
    const ev = (p: Partial<SeedEvent>): SeedEvent => ({ ...DEMO_EVENT, ...p });
    for (const bad of [ev({ startMinute: 780, endMinute: 820 }), ev({ startMinute: -60 }), ev({ endMinute: 1500 }), ev({ addedPm25: NaN }), ev({ kind: 'x' as never })]) expect(() => applySeedEvent(s, bad)).toThrow(EngineError);
  });
});

describe('alerts', () => {
  const plan = defaultPlan('ground-a', DATE);
  const v1 = buildSeedSeries('ground-a', DATE);
  it('none when version unchanged or older; none for an irrelevant night event', () => {
    expect(evaluateAlerts({ plan, series: v1 }, { plan, series: v1 })).toEqual([]);
    expect(evaluateAlerts({ plan, series: applySeedEvent(v1, DEMO_EVENT) }, { plan, series: v1 })).toEqual([]);
    const night = applySeedEvent(v1, { kind: 'traffic', startMinute: 0, endMinute: 180, addedPm25: 40, label: 'Night traffic' });
    expect(evaluateAlerts({ plan, series: v1 }, { plan, series: night })).toEqual([]);
  });
  it('DEMO_EVENT on Ground A -> exactly one "change" alert (249.5 -> ~599 µg, best start 12:45 PM -> 11:15 AM)', () => {
    const v2 = applySeedEvent(v1, DEMO_EVENT);
    expect(simulate(plan, v1, 'hourly').totalUg).toBe(249.5);
    const out = evaluateAlerts({ plan, series: v1 }, { plan, series: v2 });
    expect(out).toHaveLength(1);
    const a = out[0]!;
    expect(a.severity).toBe('change'); expect(a.id).toBe('ground-a-v2'); expect(a.groundId).toBe('ground-a');
    expect([a.evidenceVersionFrom, a.evidenceVersionTo]).toEqual([1, 2]); expect(a.createdAt).toBe(v2.evidence.fetchedAt);
    expect(a.before.bestStartMinute).toBe(765); expect(a.after.bestStartMinute).toBe(675);
    expect(a.message).toContain('249.5 µg'); expect(a.message).toMatch(/12:45 PM to 11:15 AM/);
    expect(a.title).toBe('Air conditions changed for ground-a');
  });
  it('watch (5–10%) vs change (≥10%) vs silent (<5%) when the best start is stable', () => {
    const inc = seriesFrom(Array.from({ length: 25 }, (_, i) => 20 + 3 * i)); // always rising -> earliest start is always best
    const scaled = (f: number, version: number) => ({ ...inc, points: inc.points.map((p) => ({ ...p, pm25: p.pm25 * f })), evidence: { ...inc.evidence, version } });
    const sev = (f: number) => evaluateAlerts({ plan, series: inc }, { plan, series: scaled(f, 2) }).map((a) => a.severity);
    expect(sev(1.03)).toEqual([]); expect(sev(1.07)).toEqual(['watch']); expect(sev(1.12)).toEqual(['change']);
    expect(sev(1.0499)).toEqual([]); expect(sev(1.05)).toEqual(['watch']);
    expect(sev(1.0999)).toEqual(['watch']); expect(sev(1.1)).toEqual(['change']);
    expect(sev(0.9501)).toEqual([]); expect(sev(0.95)).toEqual(['watch']);
    expect(sev(0.9001)).toEqual(['watch']); expect(sev(0.90)).toEqual(['change']);
  });
  it('reports an increase from zero without inventing a percentage', () => {
    const zero = seriesFrom(Array(25).fill(0));
    const next = seriesFrom(Array(25).fill(10));
    next.evidence.version = 2;
    const alerts = evaluateAlerts({ plan, series: zero }, { plan, series: next });
    expect(alerts).toHaveLength(1);
    expect(alerts[0]!.severity).toBe('change');
    expect(alerts[0]!.message).not.toMatch(/%|Infinity|NaN/);
  });
});

describe('brief', () => {
  const plan = defaultPlan('ground-a', DATE);
  const r = simulate(plan, buildSeedSeries('ground-a', DATE), 'quick');
  it('headline, bullets, caveat verbatim, template', () => {
    const b = buildBrief(r);
    expect(b.headline).toBe("Starting at 2:00 PM, you'd inhale an estimated 217.4 µg of PM2.5 (Quick estimate).");
    expect(b.bullets.length).toBeLessThanOrEqual(3);
    expect(b.bullets[0]).toBe('Running drills accounts for the largest share of the estimate: 38% (81.9 µg).');
    expect(b.bullets.at(-1)).toMatch(/Evidence quality: Simulated .*No on-site sensor/);
    expect(b.caveat).toBe('Estimated using synthetic demonstration data. Not a measurement. A lower estimate does not establish that exercise is safe.');
    expect(b.generatedBy).toBe('template');
  });
  it('includes the optimizer reason and avoids safety claims in headline/bullets', () => {
    const opt = optimize({ plan, objective: 'order', keepWarmupFirst: true }, buildSeedSeries('ground-a', DATE));
    const b = buildBrief(simulate(plan, buildSeedSeries('ground-a', DATE), 'hourly'), opt);
    expect(b.bullets).toHaveLength(3); expect(b.bullets[1]).toBe(opt.reasons[0]);
    for (const t of [b.headline, ...b.bullets]) expect(t).not.toMatch(/\bsafe\b|healthy|recommended for health/i);
  });
  it('zero minutes gives an empty-state headline', () => {
    const z = buildBrief(simulate({ ...plan, minutes: { warmup: 0, batting: 0, fielding: 0, running: 0 } }, buildSeedSeries('ground-a', DATE), 'quick'));
    expect(z.headline).toMatch(/No training minutes/); expect(z.bullets.length).toBe(1);
  });
});

describe('purity', () => {
  it('src has no clocks, randomness, node or browser APIs; simulate JSON is repeatable', () => {
    const dir = join(__dirname, '..', 'src');
    for (const f of readdirSync(dir)) {
      const code = readFileSync(join(dir, f), 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
      expect(code, f).not.toMatch(/Date\.now|new Date|Math\.random|node:|\bwindow\.|\bdocument\.|\bprocess\.|globalThis|console\./);
    }
    const p = defaultPlan('ground-b', DATE); const s = buildSeedSeries('ground-b', DATE);
    expect(JSON.stringify(simulate(p, s, 'hourly'))).toBe(JSON.stringify(simulate(p, s, 'hourly')));
  });
});
