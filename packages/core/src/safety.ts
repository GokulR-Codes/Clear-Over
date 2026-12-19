import {
  DAY_END_MINUTE,
  MAX_ACTIVITY_MIN,
  STEP_MIN,
  type ActivityId,
  type ActivityResult,
  type ConcentrationSeries,
  type EstimationMode,
  type Minutes,
  type Plan,
} from '@cleanair/contracts/constants';
import { simulate } from './simulate';
import { formatClock } from './time';

// Fixed reference dose (750 µg ≈ 145 µg/m³ across a standard 2-hour cricket session)
// so extending session duration dynamically increases relative inhaled risk %.
export const HIGH_DOSE_BENCHMARK_UG = 750;

export type SafetyTier = 'safe' | 'playable' | 'caution' | 'avoid';

export interface VenueAssessment {
  id: string;
  name: string;
  setting: string;
  score: number; // 0..100 (higher = safer)
  riskPct: number; // 0..100 (higher = greater inhaled risk relative to 750 µg benchmark)
  totalUg: number;
  avgPm25: number;
  startMinute: number;
  endMinute: number;
  totalMinutes: number;
  tier: SafetyTier;
  tierLabel: string;
  safeToPlay: boolean;
  windKmh: number | null;
  rainMm: number | null;
  tempC: number | null;
  humidityPct: number | null;
  boundaryLayerM: number | null;
  activities: ActivityResult[];
  deltaVsWorstUg: number;
  deltaVsWorstPct: number;
  deltaVsBestUg: number;
  deltaVsBestPct: number;
  sameGridShare: boolean;
  dispersionNote: string;
  summary: string;
  isCurrent: boolean;
  isPrescribed: boolean;
  rank: number;
}

export interface VenueAlert {
  kind: 'switch-venue' | 'shift-time';
  headline: string;
  comment: string;
  currentName: string;
  bestVenueId?: string;
  bestVenueName?: string;
  bestStartMinute?: number;
  deltaPct: number;
  options: { id: string; name: string; score: number; riskPct: number }[];
}

export function scalePlanToDuration(plan: Plan, targetMinutes: number): Plan {
  const clamped = Math.max(30, Math.min(240, Math.round(targetMinutes / STEP_MIN) * STEP_MIN));
  const ids: ActivityId[] = ['warmup', 'batting', 'fielding', 'running'];
  const currentTotal = ids.reduce((s, id) => s + plan.minutes[id], 0);
  const weights: Record<ActivityId, number> =
    currentTotal > 0
      ? {
          warmup: plan.minutes.warmup / currentTotal,
          batting: plan.minutes.batting / currentTotal,
          fielding: plan.minutes.fielding / currentTotal,
          running: plan.minutes.running / currentTotal,
        }
      : { warmup: 15 / 120, batting: 45 / 120, fielding: 30 / 120, running: 30 / 120 };

  const minutes: Minutes = { warmup: 0, batting: 0, fielding: 0, running: 0 };
  for (const id of ids) {
    minutes[id] = Math.min(MAX_ACTIVITY_MIN, Math.round((weights[id] * clamped) / STEP_MIN) * STEP_MIN);
  }
  let diff = clamped - ids.reduce((s, id) => s + minutes[id], 0);
  // Adjust in 5-min steps while honoring [0..90] per drill so sum equals exact targetMinutes.
  let guard = 0;
  while (diff !== 0 && guard++ < 200) {
    const order = diff > 0 ? ['batting', 'fielding', 'running', 'warmup'] : ['running', 'batting', 'fielding', 'warmup'];
    let moved = false;
    for (const key of order as ActivityId[]) {
      if (diff > 0 && minutes[key] + STEP_MIN <= MAX_ACTIVITY_MIN) {
        minutes[key] += STEP_MIN;
        diff -= STEP_MIN;
        moved = true;
        break;
      }
      if (diff < 0 && minutes[key] - STEP_MIN >= 0) {
        minutes[key] -= STEP_MIN;
        diff += STEP_MIN;
        moved = true;
        break;
      }
    }
    if (!moved) break;
  }
  const maxStart = DAY_END_MINUTE - ids.reduce((s, id) => s + minutes[id], 0);
  return {
    ...plan,
    startMinute: Math.max(0, Math.min(plan.startMinute, maxStart)),
    minutes,
  };
}

export function classifySafety(totalUg: number): {
  score: number;
  riskPct: number;
  tier: SafetyTier;
  tierLabel: string;
  safeToPlay: boolean;
} {
  const riskPct = Math.max(0, Math.min(100, Math.round((totalUg / HIGH_DOSE_BENCHMARK_UG) * 100)));
  const score = Math.max(0, Math.min(100, 100 - riskPct));
  if (score >= 70) return { score, riskPct, tier: 'safe', tierLabel: 'Safe to play', safeToPlay: true };
  if (score >= 45) return { score, riskPct, tier: 'playable', tierLabel: 'Playable · pace drills', safeToPlay: true };
  if (score >= 25) return { score, riskPct, tier: 'caution', tierLabel: 'Caution · trim intensity', safeToPlay: false };
  return { score, riskPct, tier: 'avoid', tierLabel: 'Avoid · switch venue/time', safeToPlay: false };
}

export interface VenueInput {
  id: string;
  name: string;
  setting: string;
  series: ConcentrationSeries;
  windKmh?: number | null;
  rainMm?: number | null;
  tempC?: number | null;
  humidityPct?: number | null;
  boundaryLayerM?: number | null;
}

function buildDispersionNote(
  windKmh: number | null,
  rainMm: number | null,
  boundaryLayerM: number | null,
  humidityPct: number | null,
): string {
  const notes: string[] = [];
  if (rainMm !== null && rainMm > 0.2) notes.push(`Active rain (${rainMm.toFixed(1)} mm) washes coarse and fine dust out of the air`);
  if (windKmh !== null) {
    if (windKmh >= 14) notes.push(`Steady ${Math.round(windKmh)} km/h breeze pushes road exhaust off the outfield`);
    else if (windKmh <= 5) notes.push(`Light ${Math.round(windKmh)} km/h wind slows plume clearing near the pitch`);
    else notes.push(`Moderate ${Math.round(windKmh)} km/h airflow keeps downwind dust buildup modest`);
  }
  if (boundaryLayerM !== null) {
    if (boundaryLayerM >= 900) notes.push(`High ${Math.round(boundaryLayerM)} m mixing ceiling gives smoke room to dilute`);
    else if (boundaryLayerM < 450) notes.push(`Shallow ${Math.round(boundaryLayerM)} m mixing lid traps dust closer to breathing height`);
  }
  if (humidityPct !== null && humidityPct >= 80) {
    notes.push(`High ${Math.round(humidityPct)}% humidity swells fine aerosols (hygroscopic growth)`);
  }
  return notes.length > 0 ? notes.join('. ') + '.' : 'Derived from hourly atmospheric PM2.5 concentration and cricket drill breathing rates.';
}

export function evaluateCityVenues(
  venues: VenueInput[],
  basePlan: Plan,
  mode: EstimationMode,
): {
  ranked: VenueAssessment[];
  safeCount: number;
  current: VenueAssessment | undefined;
  best: VenueAssessment | undefined;
} {
  const raw = venues.map((v) => {
    const plan = { ...basePlan, groundId: v.id };
    const sim = simulate(plan, v.series, mode);
    const avgPm25 =
      sim.totalMinutes > 0
        ? sim.activities.reduce((s, a) => s + a.avgPm25 * a.minutes, 0) / sim.totalMinutes
        : sim.activities[0]?.avgPm25 ?? 0;
    const { score, riskPct, tier, tierLabel, safeToPlay } = classifySafety(sim.totalUg);
    return {
      id: v.id,
      name: v.name,
      setting: v.setting,
      score,
      riskPct,
      totalUg: sim.totalUg,
      avgPm25: Math.round(avgPm25 * 10) / 10,
      startMinute: sim.startMinute,
      endMinute: sim.endMinute,
      totalMinutes: sim.totalMinutes,
      tier,
      tierLabel,
      safeToPlay,
      windKmh: v.windKmh ?? null,
      rainMm: v.rainMm ?? null,
      tempC: v.tempC ?? null,
      humidityPct: v.humidityPct ?? null,
      boundaryLayerM: v.boundaryLayerM ?? null,
      activities: sim.activities,
      isCurrent: v.id === basePlan.groundId,
    };
  });

  raw.sort((a, b) => b.score - a.score || a.totalUg - b.totalUg || a.name.localeCompare(b.name));
  const worstUg = raw.at(-1)?.totalUg ?? 0;
  const bestUg = raw[0]?.totalUg ?? 0;
  const sameGridShare = raw.length > 1 && worstUg - bestUg < 1.5;

  const ranked: VenueAssessment[] = raw.map((item, idx) => {
    const parts: string[] = [];
    if (idx === 0 && raw.length > 1 && worstUg - item.totalUg > 1) {
      const pct = worstUg > 0 ? Math.round(((worstUg - item.totalUg) / worstUg) * 100) : 0;
      parts.push(`Lowest dust exposure here (${pct}% lower than ${raw.at(-1)!.name})`);
    } else if (item.tier === 'safe') {
      parts.push(`Cleaner air (~${item.avgPm25} µg/m³ PM2.5)`);
    } else if (item.tier === 'playable') {
      parts.push(`Moderate dust (~${item.avgPm25} µg/m³ PM2.5) — stay hydrated`);
    } else if (item.tier === 'caution') {
      parts.push(`Elevated PM2.5 (~${item.avgPm25} µg/m³) — heavy sprints spike risk`);
    } else {
      parts.push(`Heavy pollution (~${item.avgPm25} µg/m³ PM2.5) — skip or reschedule`);
    }

    if (item.rainMm !== null && item.rainMm > 0.2) parts.push('light rain may settle dust');
    else if (item.windKmh !== null && item.windKmh >= 14) parts.push(`breezy (${Math.round(item.windKmh)} km/h)`);
    else if (item.windKmh !== null && item.windKmh <= 5) parts.push(`calm wind (${Math.round(item.windKmh)} km/h)`);

    const deltaVsWorstUg = Math.round((worstUg - item.totalUg) * 10) / 10;
    const deltaVsWorstPct = worstUg > 0 ? Math.round((deltaVsWorstUg / worstUg) * 100) : 0;
    const deltaVsBestUg = Math.round((item.totalUg - bestUg) * 10) / 10;
    const deltaVsBestPct = item.totalUg > 0 ? Math.round((deltaVsBestUg / item.totalUg) * 100) : 0;

    return {
      ...item,
      deltaVsWorstUg,
      deltaVsWorstPct,
      deltaVsBestUg,
      deltaVsBestPct,
      sameGridShare,
      dispersionNote: buildDispersionNote(item.windKmh, item.rainMm, item.boundaryLayerM, item.humidityPct),
      summary: parts.join(' · ') + '.',
      isPrescribed: idx === 0 && item.safeToPlay,
      rank: idx + 1,
    };
  });

  const safeCount = ranked.filter((r) => r.safeToPlay).length;
  const current = ranked.find((r) => r.isCurrent);
  return { ranked, safeCount, current, best: ranked[0] };
}

const SARCASTIC_TEMPLATES = [
  (cap: string, cur: string, time: string, best: string, pct: number) =>
    `Bold strategy, ${cap} — at ${time} IST, ${cur} is NOT prescribed (unless your lungs enjoy extra dust). Please select ${best} instead (${pct}% lower inhaled risk).`,
  (cap: string, cur: string, time: string, best: string, pct: number) =>
    `Oh sure, ${cap}, let's run sprints at ${cur} at ${time} IST… said no sports doctor ever. That venue is not prescribed right now — please select ${best} (${pct}% cleaner air).`,
  (cap: string, cur: string, time: string, best: string, pct: number) =>
    `Plotting a dramatic comeback at ${cur} at ${time} IST, ${cap}? The PM2.5 is winning that toss, so ${cur} is not prescribed — please select ${best} (${pct}% less PM2.5 inhaled).`,
];

export function buildVenueAlert(
  captainName: string,
  cityName: string,
  basePlan: Plan,
  mode: EstimationMode,
  ranked: VenueAssessment[],
  currentSeries: ConcentrationSeries,
): VenueAlert | null {
  const current = ranked.find((v) => v.isCurrent);
  const best = ranked[0];
  if (!current || !best) return null;

  const cap = captainName.trim() ? `Capt. ${captainName.trim()}` : 'Skipper';
  const time = formatClock(basePlan.startMinute);

  // Case 1: A measurably safer venue exists right now in this city.
  const ugGap = current.totalUg - best.totalUg;
  const pct = current.totalUg > 0 ? Math.round((ugGap / current.totalUg) * 100) : 0;
  if (best.id !== current.id && (best.score - current.score >= 3 || pct >= 5 || (!current.safeToPlay && best.safeToPlay))) {
    const idx = Math.floor(basePlan.startMinute / 5) % SARCASTIC_TEMPLATES.length;
    const saferOptions = ranked
      .filter((v) => v.id !== current.id && v.totalUg < current.totalUg)
      .slice(0, 3)
      .map(({ id, name, score, riskPct }) => ({ id, name, score, riskPct }));
    return {
      kind: 'switch-venue',
      headline: `Not prescribed at ${time} IST — switch grounds`,
      comment: SARCASTIC_TEMPLATES[idx]!(cap, current.name, time, best.name, Math.max(1, pct)),
      currentName: current.name,
      bestVenueId: best.id,
      bestVenueName: best.name,
      deltaPct: Math.max(1, pct),
      options: saferOptions,
    };
  }

  // Case 2: All venues share similar air (e.g. same CAMS grid), and this slot is risky — suggest a cleaner hour today.
  if (!current.safeToPlay) {
    const duration = basePlan.minutes.warmup + basePlan.minutes.batting + basePlan.minutes.fielding + basePlan.minutes.running;
    const maxStart = DAY_END_MINUTE - duration;
    let bestHour = basePlan.startMinute;
    let bestHourUg = current.totalUg;
    for (let m = 300; m <= Math.min(1260, maxStart); m += 60) {
      const candidate = simulate({ ...basePlan, startMinute: m }, currentSeries, mode);
      if (candidate.totalUg < bestHourUg) {
        bestHourUg = candidate.totalUg;
        bestHour = m;
      }
    }
    const hourPct = current.totalUg > 0 ? Math.round(((current.totalUg - bestHourUg) / current.totalUg) * 100) : 0;
    if (bestHour !== basePlan.startMinute && hourPct >= 10) {
      return {
        kind: 'shift-time',
        headline: `Peak dust window across ${cityName} at ${time} IST`,
        comment: `Rough timing, ${cap} — every ground in ${cityName} shares roughly the same air at ${time} IST, and it isn't pretty. Try ${formatClock(bestHour)} IST instead (${hourPct}% cleaner) or trim your play time.`,
        currentName: current.name,
        bestStartMinute: bestHour,
        deltaPct: hourPct,
        options: [],
      };
    }
  }

  return null;
}

export interface VenueBestTime {
  bestStartMinute: number;
  bestTotalUg: number;
  bestScore: number;
  bestRiskPct: number;
  currentTotalUg: number;
  savingsUg: number;
  savingsPct: number;
}

/** Find cleanest start time on the EXACT same venue without changing grounds. */
export function findBestStartForVenue(
  basePlan: Plan,
  series: ConcentrationSeries,
  mode: EstimationMode,
): VenueBestTime {
  const duration =
    basePlan.minutes.warmup +
    basePlan.minutes.batting +
    basePlan.minutes.fielding +
    basePlan.minutes.running;
  const current = simulate(basePlan, series, mode);
  const maxStart = Math.max(0, DAY_END_MINUTE - duration);
  let bestStartMinute = basePlan.startMinute;
  let bestTotalUg = current.totalUg;

  for (let m = Math.min(300, maxStart); m <= Math.min(1320, maxStart); m += 30) {
    const candidate = simulate({ ...basePlan, startMinute: m }, series, mode);
    if (candidate.totalUg < bestTotalUg - 0.1) {
      bestTotalUg = candidate.totalUg;
      bestStartMinute = m;
    }
  }

  const bestClass = classifySafety(bestTotalUg);
  const savingsUg = Math.max(0, Math.round((current.totalUg - bestTotalUg) * 10) / 10);
  const savingsPct = current.totalUg > 0 ? Math.round((savingsUg / current.totalUg) * 100) : 0;

  return {
    bestStartMinute,
    bestTotalUg,
    bestScore: bestClass.score,
    bestRiskPct: bestClass.riskPct,
    currentTotalUg: current.totalUg,
    savingsUg,
    savingsPct,
  };
}
