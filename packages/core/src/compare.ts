import { DAY_END_MINUTE, START_PRESETS, STEP_MIN, type CompareResult, type ConcentrationSeries, type EstimationMode, type Plan, type WindowResult } from '@cleanair/contracts/constants';
import { EngineError } from './errors';
import { roundHalfUp } from './round';
import { interpolate, seriesValues, validateSeries } from './series';
import { buildPrefix, leanTotal, validatePlan } from './simulate';
import { formatClock, sessionMinutes } from './time';

export function compareWindows(plan: Plan, series: ConcentrationSeries, mode: EstimationMode, startMinutes?: number[]): CompareResult {
  if (mode !== 'quick' && mode !== 'hourly') throw new EngineError('VALIDATION', 'Mode must be "quick" or "hourly".');
  validatePlan(plan, false);
  validateSeries(series);
  const starts = startMinutes && startMinutes.length > 0 ? startMinutes : START_PRESETS.map((p) => p.minute);
  const total = sessionMinutes(plan);
  const values = seriesValues(series);
  const P = mode === 'hourly' ? buildPrefix(values) : null;
  const r1 = (x: number): number => roundHalfUp(x, 1);

  const rows: { start: number; exact: number }[] = [];
  const seen = new Set<number>();
  for (const s of starts) {
    if (!Number.isInteger(s) || s < 0 || s > DAY_END_MINUTE || s % STEP_MIN !== 0) throw new EngineError('VALIDATION', 'Start times must be multiples of 5 minutes within the day.');
    if (seen.has(s) || s + total > DAY_END_MINUTE) continue; // skip duplicates and windows that run past midnight
    seen.add(s);
    rows.push({ start: s, exact: leanTotal(mode, plan.order, plan.minutes, s, values, P) });
  }
  if (rows.length === 0) throw new EngineError('VALIDATION', 'No practice window fits before midnight with this plan.');

  let lowest = rows[0]!;
  let worst = rows[0]!;
  for (const r of rows) {
    if (r.exact < lowest.exact - 1e-9) lowest = r; // ties: first lowest wins
    if (r.exact > worst.exact + 1e-9) worst = r;
  }

  const windows: WindowResult[] = rows.map((r) => {
    const preset = START_PRESETS.find((p) => p.minute === r.start);
    const isLowest = r === lowest;
    return {
      label: preset ? preset.label : formatClock(r.start),
      startMinute: r.start,
      pm25AtStart: r1(interpolate(values, r.start)),
      totalUg: r1(r.exact),
      isLowest,
      vsLowestPct: isLowest || lowest.exact === 0 ? 0 : r1((100 * (r.exact - lowest.exact)) / lowest.exact),
    };
  });

  // Savings are derived from the DISPLAYED (rounded) totals so the arithmetic on screen adds up (491.6 − 217.4 = 274.2).
  const worstShown = r1(worst.exact);
  const lowestShown = r1(lowest.exact);
  return {
    mode, windows, lowestStartMinute: lowest.start,
    biggestSavingUg: r1(worstShown - lowestShown),
    biggestSavingPct: worstShown === 0 ? 0 : r1((100 * (worst.exact - lowest.exact)) / worst.exact),
  };
}
