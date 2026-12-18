import { describe, it, expect } from 'vitest';
import { DEFAULT_ORDER, ACTIVITIES, type Plan, type OptimizeRequest } from '@cleanair/contracts';
import { optimize, EngineError } from '../src/index';
import { A, B, C, seriesFrom } from './helpers';

const minutes = Object.fromEntries(ACTIVITIES.map((a) => [a.id, a.defaultMinutes])) as Plan['minutes'];
const plan = (startMinute: number, m = minutes): Plan => ({ groundId: 'test', date: '2026-12-19', startMinute, order: [...DEFAULT_ORDER], minutes: m });
const req = (p: Plan, objective: OptimizeRequest['objective'] = 'order', keepWarmupFirst = true): OptimizeRequest => ({ plan: p, objective, keepWarmupFirst });
const SA = seriesFrom(A);
const near = (got: number, want: number) => expect(Math.abs(got - want)).toBeLessThanOrEqual(0.05);

describe('optimize — golden reorders (Ground A, warm-up pinned first)', () => {
  it('6 AM, 10 AM, 2 PM, 6 PM', () => {
    const r6 = optimize(req(plan(360)), SA);
    expect(r6.recommendedPlan.order.join('>')).toBe('warmup>batting>fielding>running'); near(r6.recommended.totalUg, 455.6); near(r6.savedPct, 1.4);
    const r10 = optimize(req(plan(600)), SA);
    expect(r10.recommendedPlan.order.join('>')).toBe('warmup>batting>fielding>running'); near(r10.recommended.totalUg, 284.9); near(r10.savedPct, 2.6); expect(r10.meaningful).toBe(true);
    const r14 = optimize(req(plan(840)), SA);
    expect(r14.recommendedPlan.order.join('>')).toBe('warmup>running>fielding>batting'); near(r14.recommended.totalUg, 247.3); near(r14.savedPct, 0.9);
    expect(r14.meaningful).toBe(false); expect(r14.reasons[0]).toMatch(/hardly worth it/); expect(r14.reasons.join(' ')).toMatch(/Starting at/);
    const r18 = optimize(req(plan(1080)), SA);
    expect(r18.savedUg).toBe(0); expect(r18.recommendedPlan.order).toEqual(DEFAULT_ORDER); expect(r18.reasons[0]).toBe('This arrangement is already the lowest we can find.');
  });
});

describe('optimize — invariants', () => {
  it('never changes minutes, never worse than baseline, honours keepWarmupFirst', () => {
    for (const vals of [A, B, C]) for (const s of [360, 600, 840, 1080]) for (const obj of ['order', 'order-and-start'] as const) {
      const r = optimize(req(plan(s), obj), seriesFrom(vals));
      expect(r.recommendedPlan.minutes).toEqual(minutes);
      expect(Object.values(r.recommendedPlan.minutes).reduce((a, b) => a + b, 0)).toBe(120);
      expect(r.recommended.totalUg).toBeLessThanOrEqual(r.baseline.totalUg);
      expect(r.savedUg).toBeGreaterThanOrEqual(0);
      expect(r.recommendedPlan.order[0]).toBe('warmup');
      expect(r.recommendedPlan.startMinute + 120).toBeLessThanOrEqual(1440);
      if (obj === 'order') expect(r.recommendedPlan.startMinute).toBe(s);
    }
  });
  it('candidate counts and top alternatives', () => {
    expect(optimize(req(plan(840)), SA).candidatesEvaluated).toBe(6);
    expect(optimize(req(plan(840), 'order', false), SA).candidatesEvaluated).toBe(24);
    const r = optimize(req(plan(840), 'order-and-start'), SA);
    expect(r.topAlternatives.length).toBeLessThanOrEqual(5);
    expect(r.topAlternatives[0]!.plan).toEqual(r.recommendedPlan);
    for (let i = 1; i < r.topAlternatives.length; i++) expect(r.topAlternatives[i]!.totalUg).toBeGreaterThanOrEqual(r.topAlternatives[i - 1]!.totalUg);
  });
  it('enforces the warm-up pin even if the captain moved warm-up last', () => {
    const moved: Plan = { ...plan(840), order: ['running', 'batting', 'fielding', 'warmup'] };
    const fixedStart = optimize(req(moved), SA);
    expect(fixedStart.candidatesEvaluated).toBe(6);
    expect(fixedStart.baseline.plan.order).toEqual(moved.order);
    expect(fixedStart.recommendedPlan.order[0]).toBe('warmup');
    expect(fixedStart.topAlternatives.every(c => c.plan.order[0] === 'warmup')).toBe(true);
    expect(fixedStart.savedUg).toBeLessThan(0);
    expect(fixedStart.reasons[0]).toMatch(/increase estimated exposure/);
    expect(fixedStart.meaningful).toBe(false);
    const flexible = optimize(req(moved, 'order-and-start'), SA);
    expect(flexible.candidatesEvaluated).toBe(6 * 69);
    expect(flexible.recommendedPlan.order[0]).toBe('warmup');
    expect(flexible.recommended.totalUg).toBeLessThan(flexible.baseline.totalUg);
    expect(flexible.recommendedPlan.minutes).toEqual(moved.minutes);
  });
  it('is deterministic across runs', () => {
    const j = () => JSON.stringify(optimize(req(plan(840), 'order-and-start', false), seriesFrom(B)));
    expect(j()).toBe(j()); expect(j()).toBe(j());
  });
  it('tie-break: flat series keeps baseline order and start', () => {
    const flat = seriesFrom(Array(25).fill(50));
    for (const obj of ['order', 'order-and-start'] as const) {
      const r = optimize(req(plan(840), obj, false), flat);
      expect(r.recommendedPlan.order).toEqual(DEFAULT_ORDER); expect(r.recommendedPlan.startMinute).toBe(840);
      expect(r.savedUg).toBe(0); expect(r.meaningful).toBe(false); expect(r.reasons[0]).toBe('This arrangement is already the lowest we can find.');
    }
  });
  it('order-and-start finds a clearly better start for A and says so', () => {
    const r = optimize(req(plan(360), 'order-and-start'), SA);
    expect(r.recommendedPlan.startMinute).toBeGreaterThan(600); expect(r.meaningful).toBe(true); expect(r.savedPct).toBeGreaterThan(30);
    expect(r.reasons.join(' ')).toMatch(/Starting at|Best arrangement/);
  });
  it('zero-minute plan and bad input', () => {
    const z = optimize(req(plan(840, { warmup: 0, batting: 0, fielding: 0, running: 0 }), 'order-and-start'), SA);
    expect(z.savedUg).toBe(0); expect(z.recommendedPlan.startMinute).toBe(840);
    expect(() => optimize(req(plan(1380)), SA)).toThrow(EngineError);
    expect(() => optimize({ ...req(plan(840)), objective: 'nope' as never }, SA)).toThrow(EngineError);
  });
  it('does not mutate its input', () => {
    const p = plan(840); const before = JSON.stringify(p);
    optimize(req(p, 'order-and-start'), SA); expect(JSON.stringify(p)).toBe(before);
  });
});
