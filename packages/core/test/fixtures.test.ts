import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { defaultPlan, simulate } from '../src/index';
import { buildSeedSeries } from '../test/seed';

describe('fixtures/golden.json stays in sync with the engine', () => {
  const g = JSON.parse(readFileSync(new URL('../fixtures/golden.json', import.meta.url), 'utf8'));
  it('quick + hourly entries reproduce exactly', () => {
    for (const mode of ['quick', 'hourly'] as const) {
      expect(g[mode]).toHaveLength(12);
      for (const e of g[mode]) {
        expect(simulate({ ...defaultPlan(e.groundId, g.date), startMinute: e.startMinute }, buildSeedSeries(e.groundId, g.date), mode).totalUg).toBe(e.actual);
        expect(Math.abs(e.actual - e.expected)).toBeLessThanOrEqual(g.toleranceUg);
      }
    }
    expect(g.aha).toMatchObject({ quick: 388.1, hourly: 589.9 });
  });
});
