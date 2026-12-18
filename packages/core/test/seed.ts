import { DAY_END_MINUTE, type ConcentrationSeries, type Ground, type SeedEvent } from '@cleanair/contracts';
import { EngineError } from '../src/errors';
import { roundHalfUp } from '../src/round';
import { validateSeries } from '../src/series';

export const SEED_GROUND_IDS = ['ground-a', 'ground-b', 'ground-c'] as const;

// Historical arithmetic fixtures, excluded from browser and server code.
export const DEMO_EVENT: SeedEvent = { kind: 'burning', startMinute: 780, endMinute: 1020, addedPm25: 90, label: 'Waste burning reported upwind' };

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

// Ground A, 25 hourly points (00:00 … 24:00). Synthetic.
const A = [60, 58, 56, 55, 62, 78, 95, 90, 82, 73, 65, 56, 49, 45, 42, 47, 57, 69, 80, 86, 84, 76, 68, 63, 60];
const SPIKE: Record<number, number> = { 14: 20, 15: 75, 16: 35 }; // synthetic burning event on Ground B
const SERIES: Record<string, number[]> = {
  'ground-a': A,
  'ground-b': A.map((v, h) => roundHalfUp(v * 1.3, 0) + (SPIKE[h] ?? 0)),
  'ground-c': A.map((v) => roundHalfUp(v * 0.78, 0)),
};

const GROUNDS: Ground[] = [
  {
    id: 'ground-a', name: 'Campus Cricket Ground A', description: 'Inner-campus, tree-lined and calm.', lat: 12.9716, lon: 77.5946,
    map: {
      ground: { x: 50, y: 50 },
      stations: [{ id: 'st-a', name: 'City Station (≈1.2 km)', x: 72, y: 28 }],
      roads: [{ id: 'rd-a-campus', name: 'Campus Road', points: [[8, 66], [38, 60], [68, 66], [96, 58]] }],
      sources: [{ id: 'src-a-gate', label: 'Main gate traffic (illustrative)', x: 80, y: 62, kind: 'traffic' }],
      windFromDeg: 45,
    },
  },
  {
    id: 'ground-b', name: 'North Maidan (near highway)', description: 'Open maidan right next to a busy highway.', lat: 12.988, lon: 77.5812,
    map: {
      ground: { x: 50, y: 50 },
      stations: [],
      roads: [{ id: 'rd-b-hwy', name: 'Highway (illustrative)', points: [[0, 30], [34, 36], [68, 30], [100, 24]] }],
      sources: [
        { id: 'src-b-traffic', label: 'Highway traffic (illustrative)', x: 56, y: 34, kind: 'traffic' },
        { id: 'src-b-burning', label: 'Waste burning, south-west (illustrative)', x: 20, y: 78, kind: 'burning' },
      ],
      windFromDeg: 225,
    },
  },
  {
    id: 'ground-c', name: 'Riverside Practice Nets', description: 'Practice nets by the river, with industry upwind.', lat: 12.9552, lon: 77.607,
    map: {
      ground: { x: 50, y: 50 },
      stations: [{ id: 'st-c', name: 'Far Station (≈6.5 km)', x: 92, y: 10 }],
      roads: [{ id: 'rd-c-river', name: 'River (illustrative)', points: [[0, 70], [30, 62], [60, 72], [100, 64]] }],
      sources: [{ id: 'src-c-industrial', label: 'Industrial estate, upwind (illustrative)', x: 18, y: 20, kind: 'industrial' }],
      windFromDeg: 315,
    },
  },
];

/** The three demo grounds with schematic (illustrative) map features. Returns fresh copies. */
export function listSeedGrounds(): Ground[] {
  return JSON.parse(JSON.stringify(GROUNDS)) as Ground[];
}

/** Deterministic synthetic series. `version` only labels the evidence version (events are layered on with applySeedEvent). */
export function buildSeedSeries(groundId: string, date: string, version = 1): ConcentrationSeries {
  if (typeof date !== 'string' || !DATE_RE.test(date)) throw new EngineError('VALIDATION', 'Date must look like 2026-12-19.');
  if (!Object.hasOwn(SERIES, groundId)) throw new EngineError('NOT_FOUND', `Unknown ground "${groundId}".`);
  const values = SERIES[groundId]!;
  return {
    groundId, date,
    points: values.map((pm25, i) => ({ minute: i * 60, pm25 })),
    evidence: {
      quality: 'simulated', sourceKind: 'synthetic', source: 'Synthetic demonstration profile',
      stationName: null, stationDistanceKm: null, observedAt: null, fetchedAt: `${date}T00:00:00+05:30`, version,
      missing: ['No on-site sensor', 'No wind measurements', 'Not a real measurement — demonstration data only'],
      notes: [],
    },
  };
}

/** Returns a NEW series with a triangular PM2.5 bump added; bumps evidence.version. Never mutates its input. */
export function applySeedEvent(series: ConcentrationSeries, event: SeedEvent): ConcentrationSeries {
  validateSeries(series);
  const { startMinute: s, endMinute: e, addedPm25: add } = event;
  if (!['burning', 'traffic', 'construction'].includes(event.kind)) throw new EngineError('VALIDATION', 'Unknown event kind.');
  if (!Number.isFinite(s) || !Number.isFinite(e) || s < 0 || e > DAY_END_MINUTE) throw new EngineError('VALIDATION', 'Event must lie within the day (00:00 to 24:00).');
  if (e - s < 60) throw new EngineError('VALIDATION', 'Event must last at least 60 minutes.');
  if (!Number.isFinite(add) || add < 0) throw new EngineError('VALIDATION', 'Event size must be a non-negative number.');
  const mid = (s + e) / 2;
  const half = (e - s) / 2;
  return {
    ...series,
    points: series.points.map((p) => (p.minute >= s && p.minute <= e ? { minute: p.minute, pm25: p.pm25 + add * (1 - Math.abs(p.minute - mid) / half) } : { ...p })),
    evidence: { ...series.evidence, version: series.evidence.version + 1, missing: [...series.evidence.missing], notes: [...series.evidence.notes, event.label] },
  };
}
