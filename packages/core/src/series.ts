import type { ConcentrationSeries } from '@cleanair/contracts';
import { EngineError } from './errors';

/** Throws EngineError('VALIDATION') unless the series has 25 hourly points (0,60..1440) with finite, non-negative PM2.5. */
export function validateSeries(series: ConcentrationSeries): void {
  const pts = series?.points;
  if (!Array.isArray(pts) || pts.length !== 25) throw new EngineError('VALIDATION', 'Air-quality series must have 25 hourly points (00:00 to 24:00).');
  for (let i = 0; i < 25; i++) {
    const p = pts[i];
    if (p?.minute !== i * 60) throw new EngineError('VALIDATION', `Series point ${i} must be at minute ${i * 60}.`);
    // Even a full day of these values must have a finite prefix sum.
    if (!Number.isFinite(p.pm25) || p.pm25 < 0 || p.pm25 > Number.MAX_VALUE / 1441) {
      throw new EngineError('VALIDATION', `Series point ${i} has an invalid PM2.5 value.`);
    }
  }
}

/** Flat PM2.5 values (length 25) for fast repeated interpolation. */
export function seriesValues(series: ConcentrationSeries): number[] {
  return series.points.map((p) => p.pm25);
}

/** Linear interpolation over the 25 hourly values, clamped to [0, 1440]. */
export function interpolate(values: readonly number[], minute: number): number {
  const t = minute < 0 ? 0 : minute > 1440 ? 1440 : minute;
  const i = Math.floor(t / 60);
  if (i >= 24) return values[24]!;
  const f = (t - i * 60) / 60;
  const a = values[i]!;
  return a + (values[i + 1]! - a) * f;
}

/** PM2.5 (µg/m³) at an absolute minute-since-midnight, linearly interpolated, clamped to the day. */
export function valueAt(series: ConcentrationSeries, minute: number): number {
  if (!Number.isFinite(minute)) throw new EngineError('VALIDATION', 'Minute must be a finite number.');
  validateSeries(series);
  return interpolate(seriesValues(series), minute);
}
