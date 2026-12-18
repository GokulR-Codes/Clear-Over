import type { Alert, ConcentrationSeries, Plan } from '@cleanair/contracts';
import { optimizeWithBaseline } from './optimize';
import { roundHalfUp } from './round';
import { formatClock } from './time';

type Side = { plan: Plan; series: ConcentrationSeries };

const best = (s: Side) => optimizeWithBaseline({ plan: s.plan, objective: 'order-and-start', keepWarmupFirst: true }, s.series);

/** At most one alert, only when the evidence version advanced AND something material changed (no noise otherwise). */
export function evaluateAlerts(prev: Side, next: Side): Alert[] {
  const from = prev.series.evidence.version;
  const to = next.series.evidence.version;
  if (to <= from) return [];

  const { result: pb, baselineExact: fromMass } = best(prev);
  const { result: nb, baselineExact: toMass } = best(next);
  const before = pb.baseline.totalUg;
  const after = nb.baseline.totalUg;
  const pct = fromMass === 0 ? null : 100 * (toMass - fromMass) / fromMass;
  const magnitude = Math.abs(pct ?? 0) + 1e-9;
  const bestMoved = pb.recommendedPlan.startMinute !== nb.recommendedPlan.startMinute;
  const severity = bestMoved || (fromMass === 0 && toMass > 0) || magnitude >= 10 ? 'change' : magnitude >= 5 ? 'watch' : null;
  if (severity === null) return [];

  const groundId = next.plan.groundId;
  const change = pct === null ? '' : ` (${pct > 0 ? '+' : ''}${roundHalfUp(pct, 1).toFixed(1)}%)`;
  const startText = bestMoved
    ? `The lowest-exposure start we can find moved from ${formatClock(pb.recommendedPlan.startMinute)} to ${formatClock(nb.recommendedPlan.startMinute)}.`
    : `The lowest-exposure start we can find stays at ${formatClock(nb.recommendedPlan.startMinute)}.`;
  return [{
    id: `${groundId}-v${to}`, groundId, severity,
    title: severity === 'change' ? `Air conditions changed for ${groundId}` : `Air quality is shifting for ${groundId}`,
    message: `Estimated exposure for the ${formatClock(next.plan.startMinute)} plan (hour-by-hour) went from ${before.toFixed(1)} µg to ${after.toFixed(1)} µg${change}. ${startText}`,
    createdAt: next.series.evidence.fetchedAt,
    evidenceVersionFrom: from, evidenceVersionTo: to,
    before: { bestStartMinute: pb.recommendedPlan.startMinute, totalUg: pb.recommended.totalUg },
    after: { bestStartMinute: nb.recommendedPlan.startMinute, totalUg: nb.recommended.totalUg },
  }];
}
