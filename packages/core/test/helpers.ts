import type { ConcentrationSeries } from '@cleanair/contracts';

/** Literal §4 arrays — an independent oracle for the seed generator. */
export const A = [60,58,56,55,62,78,95,90,82,73,65,56,49,45,42,47,57,69,80,86,84,76,68,63,60];
export const B = [78,75,73,72,81,101,124,117,107,95,85,73,64,59,75,136,109,90,104,112,109,99,88,82,78];
export const C = [47,45,44,43,48,61,74,70,64,57,51,44,38,35,33,37,44,54,62,67,66,59,53,49,47];

export function seriesFrom(values: number[], groundId = 'test'): ConcentrationSeries {
  return {
    groundId, date: '2026-12-19',
    points: values.map((pm25, i) => ({ minute: i * 60, pm25 })),
    evidence: { quality: 'simulated', sourceKind: 'synthetic', source: 'Synthetic demonstration profile', stationName: null, stationDistanceKm: null, observedAt: null, fetchedAt: '2026-12-19T00:00:00+05:30', version: 1, missing: [], notes: [] },
  };
}
