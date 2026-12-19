import { describe, expect, it } from 'vitest';
import type { ConcentrationSeries } from '@cleanair/contracts/constants';
import {
  buildVenueAlert,
  classifySafety,
  defaultPlan,
  evaluateCityVenues,
  findBestStartForVenue,
  scalePlanToDuration,
  sessionMinutes,
} from '../src/index';

function makeSeries(groundId: string, pm25: number): ConcentrationSeries {
  return {
    groundId,
    date: '2026-11-21',
    points: Array.from({ length: 25 }, (_, h) => ({ minute: h * 60, pm25 })),
    evidence: {
      sourceKind: 'cams',
      source: 'Test CAMS',
      quality: 'unknown',
      stationName: null,
      stationDistanceKm: null,
      observedAt: null,
      fetchedAt: '2026-12-19T10:00:00+05:30',
      version: 1,
      missing: [],
      notes: [],
    },
  };
}

describe('safety scoring, scaling & sarcastic alerts', () => {
  it('scales drill durations cleanly within valid 0..90 bounds and clamps midnight start', () => {
    const base = { ...defaultPlan('st-johns', '2026-11-21'), startMinute: 1320 };
    const extended = scalePlanToDuration(base, 240);
    expect(sessionMinutes(extended)).toBe(240);
    expect(extended.startMinute).toBe(1200);
    for (const v of Object.values(extended.minutes)) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(90);
      expect(v % 5).toBe(0);
    }

    const shorter = scalePlanToDuration(base, 60);
    expect(sessionMinutes(shorter)).toBe(60);
  });

  it('raises relative inhaled risk % and lowers safety score as dose grows', () => {
    const clean = classifySafety(120);
    const moderate = classifySafety(360);
    const heavy = classifySafety(650);
    expect(clean.tier).toBe('safe');
    expect(clean.safeToPlay).toBe(true);
    expect(moderate.riskPct).toBeGreaterThan(clean.riskPct);
    expect(moderate.score).toBeLessThan(clean.score);
    expect(heavy.tier).toBe('avoid');
    expect(heavy.safeToPlay).toBe(false);
  });

  it('ranks venues safest first and fires sarcastic switch-venue alert when a better option exists', () => {
    const plan = { ...defaultPlan('dirty-ground', '2026-11-21'), startMinute: 840 };
    const dirty = makeSeries('dirty-ground', 120);
    const clean = makeSeries('clean-ground', 25);
    const result = evaluateCityVenues(
      [
        { id: 'dirty-ground', name: 'Dust Bowl', setting: 'Roadside', series: dirty, windKmh: 3, rainMm: 0 },
        { id: 'clean-ground', name: 'Green Oval', setting: 'Coastal', series: clean, windKmh: 16, rainMm: 0 },
      ],
      plan,
      'hourly',
    );
    expect(result.ranked[0]?.id).toBe('clean-ground');
    expect(result.ranked[0]?.isPrescribed).toBe(true);
    expect(result.safeCount).toBe(1);
    expect(result.ranked[0]?.summary).toContain('breezy');

    const alert = buildVenueAlert('Aarav', 'Demo City', plan, 'hourly', result.ranked, dirty);
    expect(alert?.kind).toBe('switch-venue');
    expect(alert?.comment).toContain('Capt. Aarav');
    expect(alert?.comment).toContain('Dust Bowl');
    expect(alert?.comment).toContain('Green Oval');
    expect(alert?.options[0]?.id).toBe('clean-ground');
  });

  it('suggests shifting hours when venues share the same high-pollution air and a cleaner hour exists', () => {
    const pm = Array.from({ length: 25 }, (_, h) => (h >= 18 ? 160 : 30));
    const series: ConcentrationSeries = {
      ...makeSeries('same-a', 0),
      points: pm.map((p, h) => ({ minute: h * 60, pm25: p })),
    };
    const plan = { ...defaultPlan('same-a', '2026-11-21'), startMinute: 1080 };
    const evaluated = evaluateCityVenues(
      [
        { id: 'same-a', name: 'Ground A', setting: 'City', series },
        { id: 'same-b', name: 'Ground B', setting: 'City', series: { ...series, groundId: 'same-b' } },
      ],
      plan,
      'hourly',
    );
    const alert = buildVenueAlert('Riya', 'Testburg', plan, 'hourly', evaluated.ranked, series);
    expect(alert?.kind).toBe('shift-time');
    expect(alert?.bestStartMinute).toBeLessThan(1080);
  });

  it('finds the cleanest start time for a single selected venue without changing grounds', () => {
    const pm = Array.from({ length: 25 }, (_, h) => (h === 10 || h === 11 ? 25 : 130));
    const series: ConcentrationSeries = {
      ...makeSeries('kotla', 0),
      points: pm.map((p, h) => ({ minute: h * 60, pm25: p })),
    };
    const plan = { ...defaultPlan('kotla', '2026-11-21'), startMinute: 840 };
    const best = findBestStartForVenue(plan, series, 'hourly');
    expect(best.bestStartMinute).toBeGreaterThanOrEqual(540);
    expect(best.bestStartMinute).toBeLessThanOrEqual(630);
    expect(best.savingsPct).toBeGreaterThan(50);
    expect(best.bestTotalUg).toBeLessThan(best.currentTotalUg);
  });
});
