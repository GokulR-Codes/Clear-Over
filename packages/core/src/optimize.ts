import { ACTIVITIES, ACTIVITY_IDS, DAY_END_MINUTE, MEANINGFUL_SAVING_PCT, type ActivityId, type ConcentrationSeries, type OptimizeResult, type Plan } from '@cleanair/contracts/constants';
import type { OptimizeRequest } from '@cleanair/contracts';
import { EngineError } from './errors';
import { roundHalfUp } from './round';
import { seriesValues, validateSeries } from './series';
import { buildPrefix, leanTotal, simulate, validatePlan } from './simulate';
import { formatClock, sessionMinutes } from './time';

interface Candidate { order: ActivityId[]; key: string; start: number; exact: number; q: number }

const LABEL = Object.fromEntries(ACTIVITIES.map((a) => [a.id, a.label])) as Record<ActivityId, string>;
const orderKey = (o: readonly ActivityId[]): string => o.join('>');
const ceil5 = (x: number): number => Math.ceil(x / 5) * 5;
const r1 = (x: number): number => roundHalfUp(x, 1);

/** All 24 permutations, sorted lexicographically by their order string (deterministic enumeration). */
const ALL_ORDERS: ActivityId[][] = (() => {
  const out: ActivityId[][] = [];
  const rec = (rest: ActivityId[], acc: ActivityId[]): void => {
    if (rest.length === 0) { out.push(acc); return; }
    rest.forEach((id, i) => rec([...rest.slice(0, i), ...rest.slice(i + 1)], [...acc, id]));
  };
  rec([...ACTIVITY_IDS], []);
  return out.sort((a, b) => (orderKey(a) < orderKey(b) ? -1 : 1));
})();

/**
 * Finds a lower-exposure ORDER (and optionally START) for the same training minutes. Always hourly.
 * It never changes any activity's minutes. Ties (within 1e-9 µg): baseline order, then closest start, then lexicographic order.
 */
export function optimize(req: OptimizeRequest, series: ConcentrationSeries): OptimizeResult {
  return optimizeWithBaseline(req, series).result;
}

// Internal only. Alert thresholds need the unrounded mass from this same calculation.
export function optimizeWithBaseline(req: OptimizeRequest, series: ConcentrationSeries) {
  const { plan, objective, keepWarmupFirst, search } = req;
  if (objective !== 'order' && objective !== 'order-and-start') throw new EngineError('VALIDATION', 'Objective must be "order" or "order-and-start".');
  validatePlan(plan);
  validateSeries(series);

  const values = seriesValues(series);
  const P = buildPrefix(values);
  const total = sessionMinutes(plan);
  const baseKey = orderKey(plan.order);
  const baseStart = plan.startMinute;
  const ev = (order: readonly ActivityId[], start: number): number => leanTotal('hourly', order, plan.minutes, start, values, P);

  // A manually rearranged plan is still the comparison baseline, even if it no longer
  // satisfies the pin. Only eligible orders may be recommended or shown as alternatives.
  const orders = keepWarmupFirst ? ALL_ORDERS.filter((o) => o[0] === 'warmup') : ALL_ORDERS;
  const baselineEligible = !keepWarmupFirst || plan.order[0] === 'warmup';

  // candidate starts (multiples of 5, session must end by 24:00); the plan's own start is always included
  const lastStart = Math.min(DAY_END_MINUTE - total, search?.latestStartMinute ?? DAY_END_MINUTE - total);
  const searchStarts = (): number[] => {
    const set = new Set<number>([baseStart]);
    const step = Math.max(5, Math.floor(search?.stepMin ?? 15));
    for (let s = Math.max(0, search?.earliestStartMinute ?? 300); s <= lastStart; s += step) {
      const c = ceil5(s);
      if (c <= lastStart) set.add(c);
    }
    return [...set].sort((a, b) => a - b);
  };
  const starts = objective === 'order' ? [baseStart] : searchStarts();

  const mk = (order: ActivityId[], start: number): Candidate => {
    const exact = ev(order, start);
    return { order, key: orderKey(order), start, exact, q: Math.round(exact * 1e9) };
  };
  const cmp = (a: Candidate, b: Candidate): number =>
    a.q - b.q ||
    Number(b.key === baseKey) - Number(a.key === baseKey) ||
    Math.abs(a.start - baseStart) - Math.abs(b.start - baseStart) ||
    (a.key < b.key ? -1 : a.key > b.key ? 1 : 0) ||
    a.start - b.start;
  const pickBest = (list: Candidate[]): Candidate => list.reduce((m, c) => (cmp(c, m) < 0 ? c : m));

  const all: Candidate[] = [];
  for (const o of orders) for (const s of starts) all.push(mk(o, s));
  const best = pickBest(all);
  const baseExact = ev(plan.order, baseStart);

  const recommendedPlan: Plan = { ...plan, order: [...best.order], startMinute: best.start, minutes: { ...plan.minutes } };
  const baseline = simulate(plan, series, 'hourly');
  const recommended = simulate(recommendedPlan, series, 'hourly');

  const saved = baseExact - best.exact;
  const savedUg = r1(saved);
  const savedPct = baseExact === 0 ? 0 : r1((100 * saved) / baseExact);
  const meaningful = savedPct >= MEANINGFUL_SAVING_PCT;

  // honest side-analysis: reorder-only at the current start, and start-only with the current order
  const reorderBest = pickBest(orders.map((o) => mk(o, baseStart)));
  const reorderGain = Math.max(0, baseExact - reorderBest.exact);
  const reorderPct = baseExact === 0 ? 0 : r1((100 * reorderGain) / baseExact);
  const startBest = pickBest(searchStarts().map((s) => mk(plan.order, s)));
  const startGain = Math.max(0, baseExact - startBest.exact);
  const startPct = baseExact === 0 ? 0 : r1((100 * startGain) / baseExact);
  const startBetter = baselineEligible && startBest.start !== baseStart && startPct > 0 && startPct > reorderPct;

  const reasons: string[] = [];
  if (!baselineEligible && saved < -1e-9) {
    reasons.push(`Keeping warm-up first would increase estimated exposure by ${Math.abs(savedUg).toFixed(1)} µg. No lower estimate was found with that constraint.`);
  } else if (reorderGain > 1e-9) {
    reasons.push(`Reordering alone changes estimated exposure by ${reorderPct.toFixed(1)}% (${r1(reorderGain).toFixed(1)} µg)` + (reorderPct < MEANINGFUL_SAVING_PCT ? ' — hardly worth it on this day.' : '.'));
  } else {
    reasons.push(saved <= 1e-9 ? 'This arrangement is already the lowest we can find.' : 'Reordering alone does not change estimated exposure for this plan.');
  }
  if (startBetter) reasons.push(`Starting at ${formatClock(startBest.start)} instead of ${formatClock(baseStart)} would reduce it by ${startPct.toFixed(1)}%.`);
  if (baselineEligible && !meaningful && !reasons.some((x) => x.includes('hardly worth it'))) {
    reasons.push('Drill order barely matters on this day' + (startBetter ? '; start time is the bigger lever.' : '.'));
  }
  if (objective === 'order-and-start' && meaningful && reasons.length < 3 && (best.start !== baseStart || best.key !== baseKey)) {
    reasons.push(`Best arrangement found: ${best.order.map((id) => LABEL[id]).join(' → ')} starting at ${formatClock(best.start)}, lowering estimated exposure by ${savedPct.toFixed(1)}%.`);
  }

  const topAlternatives = [...all].sort(cmp).slice(0, 5).map((c) => ({
    plan: { ...plan, order: [...c.order], startMinute: c.start, minutes: { ...plan.minutes } } as Plan,
    totalUg: r1(c.exact),
  }));

  const result: OptimizeResult = { baseline, recommended, recommendedPlan, savedUg, savedPct, meaningful, reasons: reasons.slice(0, 3), candidatesEvaluated: all.length, topAlternatives };
  return { result, baselineExact: baseExact };
}
