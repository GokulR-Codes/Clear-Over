import { describe, it, expect } from 'vitest';
import { roundHalfUp, formatClock, valueAt, validateSeries, sessionMinutes, EngineError } from '../src/index';
import { A, seriesFrom } from './helpers';

describe('roundHalfUp', () => {
  it('fixes the 217.35 trap (naive toFixed gives 217.3 because the float is 217.3499…)', () => {
    expect((217.35).toFixed(1)).toBe('217.3'); // documents why Number(x.toFixed(1)) is a bug
    expect(roundHalfUp(217.35, 1)).toBe(217.4);
  });
  it('handles zero, negatives and other decimals', () => {
    expect(roundHalfUp(0, 1)).toBe(0);
    expect(Object.is(roundHalfUp(-0.01, 1), 0)).toBe(true); // never -0
    expect(roundHalfUp(-217.35, 1)).toBe(-217.4);
    expect(roundHalfUp(2.5, 0)).toBe(3);
    expect(roundHalfUp(1.005, 2)).toBe(1.01);
    expect(roundHalfUp(5.175, 3)).toBe(5.175);
  });
});

describe('formatClock', () => {
  it('formats edge cases', () => {
    expect(formatClock(840)).toBe('2:00 PM');
    expect(formatClock(765)).toBe('12:45 PM');
    expect(formatClock(0)).toBe('12:00 AM');
    expect(formatClock(1440)).toBe('12:00 AM');
    expect(formatClock(360)).toBe('6:00 AM');
    expect(formatClock(1080)).toBe('6:00 PM');
    expect(formatClock(690)).toBe('11:30 AM');
    expect(formatClock(725)).toBe('12:05 PM');
  });
});

describe('valueAt / validateSeries', () => {
  const s = seriesFrom(A);
  it('interpolates linearly and clamps', () => {
    expect(valueAt(s, 0)).toBe(60);
    expect(valueAt(s, 60)).toBe(58);
    expect(valueAt(s, 90)).toBe(57); // midpoint of 58 and 56
    expect(valueAt(s, 840)).toBe(42);
    expect(valueAt(s, 1440)).toBe(60);
    expect(valueAt(s, -50)).toBe(60);
    expect(valueAt(s, 5000)).toBe(60);
  });
  it('rejects malformed series', () => {
    expect(() => validateSeries(s)).not.toThrow();
    expect(() => validateSeries(seriesFrom(A.slice(0, 24)))).toThrow(EngineError);
    expect(() => validateSeries(seriesFrom([...A.slice(0, 24), NaN]))).toThrow(EngineError);
    expect(() => validateSeries(seriesFrom([...A.slice(0, 24), -1]))).toThrow(EngineError);
    const bad = seriesFrom(A); bad.points[3]!.minute = 181;
    expect(() => validateSeries(bad)).toThrow(/minute 180/);
  });
  it('rejects invalid lookups and sparse or overflowing series with an engine error', () => {
    expect(() => valueAt(s, NaN)).toThrow(EngineError);
    expect(() => valueAt(seriesFrom(A.slice(0, 24)), 1440)).toThrow(EngineError);
    expect(() => validateSeries({ ...s, points: new Array(25) })).toThrow(EngineError);
    expect(() => validateSeries(seriesFrom(A.map(() => Number.MAX_VALUE)))).toThrow(EngineError);
  });
});

describe('sessionMinutes', () => {
  it('sums the four activities', () => {
    expect(sessionMinutes({ groundId: 'x', date: '2026-12-19', startMinute: 840, order: ['warmup','running','batting','fielding'], minutes: { warmup: 15, batting: 45, fielding: 30, running: 30 } })).toBe(120);
  });
});
