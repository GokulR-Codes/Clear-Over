import { describe, it, expect } from 'vitest';
import { DEFAULT_ORDER, ALTERNATIVE_ORDER, ACTIVITIES, type ActivityId, type Plan } from '@cleanair/contracts';
import { simulate, compareWindows, EngineError } from '../src/index';
import { A, B, C, seriesFrom } from './helpers';

const minutes = Object.fromEntries(ACTIVITIES.map((a) => [a.id, a.defaultMinutes])) as Plan['minutes'];
const plan = (startMinute: number, order: ActivityId[] = DEFAULT_ORDER, m = minutes): Plan => ({ groundId: 'test', date: '2026-12-19', startMinute, order, minutes: m });
const STARTS = [360, 600, 840, 1080];
const near = (got: number, want: number) => expect(Math.abs(got - want)).toBeLessThanOrEqual(0.05);
const S = { A: seriesFrom(A), B: seriesFrom(B), C: seriesFrom(C) };

describe('§4 golden numbers', () => {
  it('quick totals, all grounds × all windows', () => {
    const want = { A: [491.6, 336.4, 217.4, 414.0], B: [641.7, 439.9, 388.1, 538.2], C: [383.0, 263.9, 170.8, 320.9] };
    for (const g of ['A', 'B', 'C'] as const) STARTS.forEach((s, i) => near(simulate(plan(s), S[g], 'quick').totalUg, want[g][i]!));
  });
  it('quick per-activity at 2 PM (Ground A) + exact 217.4', () => {
    const r = simulate(plan(840), S.A, 'quick');
    const by = Object.fromEntries(r.activities.map((a) => [a.id, a.inhaledUg]));
    expect(by).toEqual({ warmup: 12.6, batting: 66.2, fielding: 56.7, running: 81.9 });
    expect(r.totalUg).toBe(217.4); // exact 217.35 — the toFixed trap
    expect(r.avgPm25).toBe(42);
  });
  it('hourly conventional totals, all grounds × all windows', () => {
    const want = { A: [462.1, 292.6, 249.5, 434.7], B: [601.8, 381.9, 589.9, 565.4], C: [359.8, 229.2, 195.2, 338.9] };
    for (const g of ['A', 'B', 'C'] as const) STARTS.forEach((s, i) => near(simulate(plan(s), S[g], 'hourly').totalUg, want[g][i]!));
  });
  it('alternative order, Ground A hourly', () => {
    [458.0, 287.0, 254.0, 436.9].forEach((w, i) => near(simulate(plan(STARTS[i]!, ALTERNATIVE_ORDER), S.A, 'hourly').totalUg, w));
  });
  it('the aha: Ground B at 2 PM quick 388.1 vs hourly 589.9 (+52%)', () => {
    const q = simulate(plan(840), S.B, 'quick').totalUg;
    const h = simulate(plan(840), S.B, 'hourly').totalUg;
    expect([q, h]).toEqual([388.1, 589.9]);
    expect(Math.round(((h - q) / q) * 100)).toBe(52);
  });
  it('scenarios (A@6AM hourly conventional)', () => {
    const r = simulate(plan(360), S.A, 'hourly');
    expect(r.scenarios.map((s) => s.id)).toEqual(['optimistic', 'nominal', 'pessimistic']);
    near(r.scenarios[0]!.totalUg, 369.7); near(r.scenarios[1]!.totalUg, r.totalUg); near(r.scenarios[2]!.totalUg, 600.7);
  });
  it('compareWindows: 6 AM vs 2 PM gap', () => {
    const c = compareWindows(plan(840), S.A, 'quick');
    expect(c.windows.map((w) => w.label)).toEqual(['6 AM', '10 AM', '2 PM', '6 PM']);
    expect(c.windows.map((w) => w.totalUg)).toEqual([491.6, 336.4, 217.4, 414.0]);
    expect(c.windows.map((w) => w.isLowest)).toEqual([false, false, true, false]);
    expect(c.lowestStartMinute).toBe(840);
    expect(c.biggestSavingUg).toBe(274.2);
    expect(c.biggestSavingPct).toBe(55.8);
    expect(c.windows[2]!.vsLowestPct).toBe(0);
    expect(c.windows[0]!.pm25AtStart).toBe(95);
  });
});

describe('simulate invariants', () => {
  it('zero total minutes -> no NaN, one timeline point, warning', () => {
    const r = simulate(plan(840, DEFAULT_ORDER, { warmup: 0, batting: 0, fielding: 0, running: 0 }), S.A, 'hourly');
    expect(r.totalUg).toBe(0); expect(r.timeline).toHaveLength(1); expect(r.activities).toEqual([]);
    expect(r.warnings).toContain('No training minutes selected.');
    const nums = [r.avgPm25, r.totalUg, r.totalMinutes, ...r.scenarios.map((x) => x.totalUg), ...r.timeline.flatMap((t) => [t.pm25, t.cumulativeUg])];
    expect(nums.every(Number.isFinite)).toBe(true);
  });
  it('zero-minute activity is omitted from activities but order is preserved', () => {
    const r = simulate(plan(840, DEFAULT_ORDER, { ...minutes, batting: 0 }), S.A, 'quick');
    expect(r.activities.map((a) => a.id)).toEqual(['warmup', 'running', 'fielding']);
    expect(r.plan.order).toEqual(DEFAULT_ORDER);
  });
  it('rejects overflow, duplicate order ids, bad steps, bad mode', () => {
    expect(() => simulate(plan(1380), S.A, 'quick')).toThrow(/past midnight/);
    expect(() => simulate(plan(840, ['warmup', 'warmup', 'batting', 'fielding']), S.A, 'quick')).toThrow(EngineError);
    expect(() => simulate(plan(842), S.A, 'quick')).toThrow(EngineError);
    expect(() => simulate(plan(840, DEFAULT_ORDER, { ...minutes, batting: 47 }), S.A, 'quick')).toThrow(EngineError);
    expect(() => simulate(plan(840), S.A, 'weekly' as never)).toThrow(EngineError);
  });
  it('timeline: 5-min spacing, monotone, last cumulative == totalUg, first == 0', () => {
    for (const mode of ['quick', 'hourly'] as const) {
      const r = simulate(plan(840), S.B, mode);
      expect(r.timeline[0]!.cumulativeUg).toBe(0);
      expect(r.timeline[0]!.minute).toBe(840);
      expect(r.timeline.at(-1)!.minute).toBe(960);
      expect(r.timeline.at(-1)!.cumulativeUg).toBe(r.totalUg);
      r.timeline.forEach((p, i) => { if (i) { expect(p.minute - r.timeline[i - 1]!.minute).toBe(5); expect(p.cumulativeUg).toBeGreaterThanOrEqual(r.timeline[i - 1]!.cumulativeUg); } });
    }
  });
  it('is pure: identical JSON across calls, input not mutated', () => {
    const p = plan(840); const before = JSON.stringify(p);
    const a = JSON.stringify(simulate(p, S.A, 'hourly')); const b = JSON.stringify(simulate(p, S.A, 'hourly'));
    expect(a).toBe(b); expect(JSON.stringify(p)).toBe(before);
  });
  it('compare skips windows that run past midnight and rejects when none fit', () => {
    expect(compareWindows(plan(840), S.A, 'quick', [1380, 840]).windows.map((w) => w.startMinute)).toEqual([840]);
    expect(() => compareWindows(plan(840), S.A, 'quick', [1380])).toThrow(EngineError);
  });
});
