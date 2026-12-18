import { describe, expect, it, vi } from 'vitest';
import { seriesFor, snapshots, grounds, rise, nextDate, validateSite, istDate } from '../src';
import { predict, replay, replayDates } from '../src/model';
import { fetchForecast } from '../src/provider';
import parity from '../data/parity.json';

describe('real data', () => {
  it.each(Object.values(snapshots))('$date contains three consistent complete days', (day) => {
    for (const g of grounds) {
      const s = seriesFor(g.id, day);
      expect(s.points.map((p) => p.minute)).toEqual(Array.from({ length: 25 }, (_, i) => i * 60));
      expect(s.evidence.sourceKind).toBe(day.kind === 'recorded' ? 'openaq' : 'cams');
      expect(g.km).toBeLessThan(5);
      if (day.kind === 'recorded') {
        expect(day.sites[g.id]!.counts!.every((n) => n >= 1)).toBe(true);
        expect(s.evidence.stationName).toBe(g.station.name);
        expect(s.evidence.observedAt).toContain(nextDate(day.date));
      } else {
        expect(day.sites[g.id]!.grid).toHaveLength(2);
        expect(s.evidence.observedAt).toBeNull();
      }
      const next = snapshots[nextDate(day.date)];
      if (next && next.kind === day.kind) expect(s.points[24]!.pm25).toBe(next.sites[g.id]!.pm25[0]);
    }
  });
  it('preserves the Silk Board recorded rise without assigning a cause', () => {
    const day = snapshots['2026-11-08']!;
    expect(rise(day.sites['st-johns']!.pm25)).toMatchObject({ start: 18, end: 20, from: 50.25, to: 225.5 });
    expect(seriesFor('st-johns', day).evidence.notes.join(' ')).toContain('Cause unverified');
  });
  it('fails closed on gaps and unavailable upstreams', async () => {
    const site = Object.values(snapshots)[0]!.sites['st-johns']!;
    expect(() => validateSite({ ...site, pm25: site.pm25.slice(1) })).toThrow();
    expect(() => validateSite({ ...site, weather: [] })).toThrow();
    await expect(
      fetchForecast(vi.fn().mockResolvedValue(new Response(null, { status: 429 }))),
    ).rejects.toThrow('429');
    expect(istDate(Date.parse('2026-11-08T18:30Z'))).toBe('2026-11-09');
  });
  it('matches native LightGBM on 220 real out-of-sample rows', () => {
    expect(parity.x.length).toBeGreaterThanOrEqual(200);
    parity.x.forEach((row, i) =>
      predict(row).forEach((p, j) => expect(p).toBeCloseTo(parity.predictions[i]![j]!, 6)),
    );
  });
  it.each(replayDates)('estimates ordered bounded quantiles for %s', (date) => {
    for (const ground of grounds) {
      const day = snapshots[date]!;
      const band = replay(day, ground.id)!;
      expect(band.p50).toHaveLength(25);
      expect(band.p50[0]!.pm25).toBe(day.sites[ground.id]!.pm25[0]);
      band.p50.forEach((p, i) => {
        expect(p.pm25).toBeGreaterThanOrEqual(band.p10[i]!.pm25);
        expect(p.pm25).toBeLessThanOrEqual(band.p90[i]!.pm25);
        expect(p.pm25).toBeGreaterThanOrEqual(0);
        expect(p.pm25).toBeLessThanOrEqual(1000);
      });
    }
  });
});
