import { readFileSync, writeFileSync } from 'node:fs';
import { defaultPlan, simulate } from '@cleanair/core';
import { grounds, rise, seriesFor, snapshots, type SiteDay } from '@cleanair/forecast';

const archive = JSON.parse(readFileSync('.cache/eligible.json', 'utf8')) as Record<
  string,
  Record<string, SiteDay>
>;
const { fetchedAt } = JSON.parse(readFileSync('docs/coverage.json', 'utf8'));
const rows = grounds.flatMap((g) =>
  Object.entries(archive[g.id]!).map(([date, site]) => {
    const series = seriesFor(g.id, { kind: 'recorded', date, fetchedAt, sites: { [g.id]: site } });
    const presets = [6, 10, 14, 18].map((h) => {
      const plan = { ...defaultPlan(g.id, date), startMinute: h * 60 };
      const hourly = simulate(plan, series, 'hourly');
      return {
        hour: h,
        quickUg: simulate(plan, series, 'quick').totalUg,
        hourlyUg: hourly.totalUg,
        meanPm25: hourly.avgPm25,
      };
    });
    return {
      date,
      ground: g.id,
      station: g.station.name,
      replayable: !!snapshots[date],
      rise: rise(site.pm25),
      hourly: site.pm25,
      presets,
    };
  }),
);
const matches = rows
  .filter((x) => x.rise)
  .sort((a, b) => b.rise!.delta - a.rise!.delta || a.date.localeCompare(b.date));
const summary = {
  eligibleStationDays: rows.length,
  withoutRise: rows.length - matches.length,
  withRise: matches.length,
  commonMatches: matches.filter((x) => x.replayable).length,
};
writeFileSync('docs/incidents.json', JSON.stringify({ summary, matches }, null, 2) + '\n');
console.log(
  summary,
  matches.slice(0, 3).map((m) => [m.date, m.ground, m.rise]),
  matches.find((x) => x.replayable),
);
