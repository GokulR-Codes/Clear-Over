import {
  ACTIVITIES, ACTIVITY_IDS, DAY_END_MINUTE, MAX_ACTIVITY_MIN, SCENARIO_FACTORS, STEP_MIN,
  type ActivityDef, type ActivityId, type ActivityResult, type ConcentrationSeries, type EstimationMode,
  type Plan, type SimulationResult, type TimelinePoint,
} from '@cleanair/contracts/constants';
import { EngineError } from './errors';
import { roundHalfUp } from './round';
import { interpolate, seriesValues, validateSeries } from './series';

const BY_ID = Object.fromEntries(ACTIVITIES.map((a) => [a.id, a])) as Record<ActivityId, ActivityDef>;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const bad = (msg: string): never => {
  throw new EngineError('VALIDATION', msg);
};
const isStep = (x: unknown, lo: number, hi: number): boolean =>
  typeof x === 'number' && Number.isInteger(x) && x >= lo && x <= hi && x % STEP_MIN === 0;

/** Cheap structural validation (zod lives at the API edge, not here). */
export function validatePlan(plan: Plan, checkOverflow = true): void {
  if (!plan || typeof plan !== 'object') bad('Plan is missing.');
  if (typeof plan.groundId !== 'string' || plan.groundId.length === 0) bad('Plan needs a ground.');
  if (typeof plan.date !== 'string' || !DATE_RE.test(plan.date)) bad('Plan date must look like 2026-12-19.');
  if (!isStep(plan.startMinute, 0, DAY_END_MINUTE)) bad('Start time must be a multiple of 5 minutes within the day.');
  if (!Array.isArray(plan.order) || plan.order.length !== 4 || new Set(plan.order).size !== 4 || !plan.order.every((id) => (ACTIVITY_IDS as readonly string[]).includes(id))) {
    bad('Order must contain each activity exactly once.');
  }
  let total = 0;
  for (const id of ACTIVITY_IDS) {
    const m = plan.minutes?.[id];
    if (!isStep(m, 0, MAX_ACTIVITY_MIN)) bad(`${BY_ID[id].label} must be a multiple of 5 minutes between 0 and ${MAX_ACTIVITY_MIN}.`);
    total += m;
  }
  if (checkOverflow && plan.startMinute + total > DAY_END_MINUTE) bad('This would run past midnight. Choose an earlier start or shorter drills.');
}

function validateMode(mode: EstimationMode): void {
  if (mode !== 'quick' && mode !== 'hourly') bad('Mode must be "quick" or "hourly".');
}

/** prefix[k] = sum of per-minute midpoint concentrations for minutes 0..k-1 (midpoint rule on the interpolated series). */
export function buildPrefix(values: readonly number[]): Float64Array {
  const P = new Float64Array(DAY_END_MINUTE + 1);
  for (let m = 0; m < DAY_END_MINUTE; m++) P[m + 1] = P[m]! + interpolate(values, m + 0.5);
  return P;
}

/** One activity's exact (unrounded) inhaled µg. The ONLY place the core formula lives. */
function activityExact(mode: EstimationMode, P: Float64Array | null, c0: number, vent: number, a: number, b: number): number {
  return mode === 'quick' ? (c0 * vent) / 1000 * (b - a) : (vent / 1000) * (P![b]! - P![a]!);
}

/** Lean exact total (no allocation of results). Used by simulate, compare and optimize so all agree bit-for-bit. */
export function leanTotal(mode: EstimationMode, order: readonly ActivityId[], minutes: Record<ActivityId, number>, start: number, values: readonly number[], P: Float64Array | null): number {
  const c0 = mode === 'quick' ? interpolate(values, start) : 0;
  let t = start;
  let sum = 0;
  for (const id of order) {
    const m = minutes[id];
    if (m === 0) continue;
    sum += activityExact(mode, P, c0, BY_ID[id].ventilationLpm, t, t + m);
    t += m;
  }
  return sum;
}

export function simulate(plan: Plan, series: ConcentrationSeries, mode: EstimationMode): SimulationResult {
  validateMode(mode);
  validatePlan(plan);
  validateSeries(series);

  const values = seriesValues(series);
  const P = mode === 'hourly' ? buildPrefix(values) : null;
  const start = plan.startMinute;
  const c0 = interpolate(values, start);
  const r1 = (x: number): number => roundHalfUp(x, 1);

  const activities: ActivityResult[] = [];
  let t = start;
  let exactTotal = 0;
  for (const id of plan.order) {
    const m = plan.minutes[id];
    if (m === 0) continue;
    const def = BY_ID[id];
    const exact = activityExact(mode, P, c0, def.ventilationLpm, t, t + m);
    exactTotal += exact;
    activities.push({
      id, label: def.label, minutes: m, startMinute: t, endMinute: t + m, ventilationLpm: def.ventilationLpm,
      avgPm25: r1(mode === 'quick' ? c0 : (P![t + m]! - P![t]!) / m),
      inhaledUg: r1(exact),
    });
    t += m;
  }
  const totalMinutes = t - start;
  const totalUg = r1(exactTotal);

  const warnings: string[] = [];
  if (series.evidence.quality === 'simulated') warnings.push('Synthetic demonstration data — not a measurement.');
  if (totalMinutes === 0) warnings.push('No training minutes selected.');

  // timeline: every 5 minutes from session start to end inclusive; pm25 = concentration actually applied at that minute
  const concAt = (minute: number): number => (mode === 'quick' ? c0 : interpolate(values, minute));
  const timeline: TimelinePoint[] = [{ minute: start, pm25: r1(concAt(start)), cumulativeUg: 0 }];
  if (totalMinutes > 0) {
    let cum = 0;
    let minute = start;
    for (const a of activities) {
      for (; minute < a.endMinute; minute++) {
        cum += (mode === 'quick' ? c0 : interpolate(values, minute + 0.5)) * a.ventilationLpm / 1000;
        if ((minute + 1 - start) % 5 === 0) timeline.push({ minute: minute + 1, pm25: r1(concAt(minute + 1)), cumulativeUg: r1(cum) });
      }
    }
    timeline[timeline.length - 1]!.cumulativeUg = totalUg; // last point equals the headline total by construction
  }

  const avgPm25 = totalMinutes === 0 ? r1(c0) : r1(mode === 'quick' ? c0 : (P![t]! - P![start]!) / totalMinutes);

  return {
    mode,
    plan: { ...plan, order: [...plan.order], minutes: { ...plan.minutes } },
    startMinute: start, endMinute: t, totalMinutes,
    avgPm25, totalUg, activities, timeline,
    scenarios: (['optimistic', 'nominal', 'pessimistic'] as const).map((id) => ({
      id, concentrationFactor: SCENARIO_FACTORS[id], totalUg: r1(exactTotal * SCENARIO_FACTORS[id]),
    })),
    evidence: series.evidence,
    warnings,
  };
}
