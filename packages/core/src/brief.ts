import type { Brief, EvidenceQuality, OptimizeResult, SimulationResult } from '@cleanair/contracts';
import { roundHalfUp } from './round';
import { formatClock } from './time';

const QUALITY: Record<EvidenceQuality, string> = { simulated: 'Simulated', 'sensor-near': 'Sensor-near', 'sensor-far': 'Sensor-far', unknown: 'Unknown' };
const MODE: Record<SimulationResult['mode'], string> = { quick: 'Quick estimate', hourly: 'Hour-by-hour estimate' };

/** Deterministic plain-language brief. No model involved; numbers come straight from the result. */
export function buildBrief(result: SimulationResult, opt?: OptimizeResult): Brief {
  const ev = result.evidence;
  const bullets: string[] = [];
  let headline: string;

  if (result.totalMinutes === 0) {
    headline = 'No training minutes selected, so there is no exposure estimate yet.';
  } else {
    headline = `Starting at ${formatClock(result.startMinute)}, you'd inhale an estimated ${result.totalUg.toFixed(1)} µg of PM2.5 (${MODE[result.mode]}).`;
    let top = result.activities[0]!;
    for (const a of result.activities) if (a.inhaledUg > top.inhaledUg) top = a;
    const share = result.totalUg === 0 ? 0 : roundHalfUp((100 * top.inhaledUg) / result.totalUg, 0);
    bullets.push(`${top.label} accounts for the largest share of the estimate: ${share}% (${top.inhaledUg.toFixed(1)} µg).`);
    if (opt && opt.reasons[0]) bullets.push(opt.reasons[0]);
  }
  if (ev.sourceKind === 'cams' || ev.sourceKind === 'openaq') {
    bullets.push('The session lasts ' + result.totalMinutes + ' minutes at an estimated ' + result.avgPm25.toFixed(1) + ' µg/m³.');
    bullets.push(ev.stationName ? ev.stationName + ' is ' + ev.stationDistanceKm + ' km from the ground.' : 'Nearby grounds can share a CAMS forecast grid point.');
    return { headline, bullets, caveat: 'Illustrative breathing rates. Actual exposure can differ at the ground.', generatedBy: 'template' };
  }
  const missing = ev.missing.length > 0 ? ` Missing: ${ev.missing.join('; ')}.` : '';
  bullets.push(`Evidence quality: ${QUALITY[ev.quality]} (${ev.source}).${missing}`);

  return {
    headline,
    bullets: bullets.slice(0, 3),
    caveat: ev.quality === 'simulated'
      ? 'Estimated using synthetic demonstration data. Not a measurement. A lower estimate does not establish that exercise is safe.'
      : 'Estimated from limited sensor data. Not a measurement. A lower estimate does not establish that exercise is safe.',
    generatedBy: 'template',
  };
}
