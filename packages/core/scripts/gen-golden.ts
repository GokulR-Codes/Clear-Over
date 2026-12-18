// Regenerates fixtures/golden.json from the engine and checks it against the §4 oracle (±0.05).
// Run: npx vite-node scripts/gen-golden.ts   (from packages/core)
import { writeFileSync } from 'node:fs';
import { ALTERNATIVE_ORDER } from '@cleanair/contracts';
import { compareWindows, defaultPlan, optimize, simulate } from '../src/index';
import { applySeedEvent, buildSeedSeries, DEMO_EVENT } from '../test/seed';

const DATE = '2026-12-19';
const STARTS = [360, 600, 840, 1080];
const G = ['ground-a', 'ground-b', 'ground-c'] as const;
const WANT = {
  quick: { 'ground-a': [491.6, 336.4, 217.4, 414.0], 'ground-b': [641.7, 439.9, 388.1, 538.2], 'ground-c': [383.0, 263.9, 170.8, 320.9] },
  hourly: { 'ground-a': [462.1, 292.6, 249.5, 434.7], 'ground-b': [601.8, 381.9, 589.9, 565.4], 'ground-c': [359.8, 229.2, 195.2, 338.9] },
} as const;
const altWant = [458.0, 287.0, 254.0, 436.9];
const check = (name: string, got: number, want: number): number => {
  if (Math.abs(got - want) > 0.05) throw new Error(`${name}: got ${got}, §4 says ${want}`);
  return got;
};

const out: Record<string, unknown> = { contractVersion: '1.0.0', date: DATE, toleranceUg: 0.05, note: 'Synthetic demonstration data. expected = §4 oracle, actual = engine output.', quick: [], hourly: [], altOrderGroundA: [], bestReorderGroundA: [] };
for (const mode of ['quick', 'hourly'] as const) {
  for (const g of G) STARTS.forEach((s, i) => {
    const r = simulate({ ...defaultPlan(g, DATE), startMinute: s }, buildSeedSeries(g, DATE), mode);
    (out[mode] as unknown[]).push({ groundId: g, startMinute: s, order: r.plan.order, pm25: r.avgPm25, expected: WANT[mode][g][i], actual: check(`${mode} ${g} ${s}`, r.totalUg, WANT[mode][g][i]!) });
  });
}
STARTS.forEach((s, i) => {
  const r = simulate({ ...defaultPlan('ground-a', DATE), startMinute: s, order: [...ALTERNATIVE_ORDER] }, buildSeedSeries('ground-a', DATE), 'hourly');
  (out.altOrderGroundA as unknown[]).push({ startMinute: s, order: r.plan.order, expected: altWant[i], actual: check(`alt ${s}`, r.totalUg, altWant[i]!) });
});
const bestWant: [number, string, number][] = [[360, 'warmup>batting>fielding>running', 455.6], [600, 'warmup>batting>fielding>running', 284.9], [840, 'warmup>running>fielding>batting', 247.3], [1080, 'warmup>running>batting>fielding', 434.7]];
for (const [s, ord, want] of bestWant) {
  const r = optimize({ plan: { ...defaultPlan('ground-a', DATE), startMinute: s }, objective: 'order', keepWarmupFirst: true }, buildSeedSeries('ground-a', DATE));
  (out.bestReorderGroundA as unknown[]).push({ startMinute: s, order: r.recommendedPlan.order.join('>'), expectedOrder: ord, expected: want, actual: check(`best ${s}`, r.recommended.totalUg, want), savedPct: r.savedPct, meaningful: r.meaningful });
}
const a2 = simulate(defaultPlan('ground-a', DATE), buildSeedSeries('ground-a', DATE), 'quick');
out.perActivityGroundA2pmQuick = Object.fromEntries(a2.activities.map((a) => [a.id, a.inhaledUg]));
out.windowGapGroundA = (({ biggestSavingUg, biggestSavingPct, lowestStartMinute }) => ({ biggestSavingUg, biggestSavingPct, lowestStartMinute }))(compareWindows(defaultPlan('ground-a', DATE), buildSeedSeries('ground-a', DATE), 'quick'));
out.aha = { groundId: 'ground-b', startMinute: 840, quick: check('aha quick', simulate(defaultPlan('ground-b', DATE), buildSeedSeries('ground-b', DATE), 'quick').totalUg, 388.1), hourly: check('aha hourly', simulate(defaultPlan('ground-b', DATE), buildSeedSeries('ground-b', DATE), 'hourly').totalUg, 589.9) };
const p = defaultPlan('ground-a', DATE); const v1 = buildSeedSeries('ground-a', DATE); const v2 = applySeedEvent(v1, DEMO_EVENT);
const o1 = optimize({ plan: p, objective: 'order-and-start', keepWarmupFirst: true }, v1); const o2 = optimize({ plan: p, objective: 'order-and-start', keepWarmupFirst: true }, v2);
out.demoEvent = { event: DEMO_EVENT, groundId: 'ground-a', planTotalBefore: o1.baseline.totalUg, planTotalAfter: o2.baseline.totalUg, bestStartBefore: o1.recommendedPlan.startMinute, bestStartAfter: o2.recommendedPlan.startMinute };
writeFileSync(new URL('../fixtures/golden.json', import.meta.url), JSON.stringify(out, null, 1) + '\n');
console.log('golden.json written');
