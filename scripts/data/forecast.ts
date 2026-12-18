import { writeFileSync, renameSync } from 'node:fs';
import { fetchForecast } from '../../packages/forecast/src/provider';

const days = await fetchForecast();
const path = 'packages/forecast/data/forecast.json';
writeFileSync(path + '.tmp', JSON.stringify(days) + '\n');
renameSync(path + '.tmp', path);
console.log(
  'Stored CAMS and weather for',
  days.map((d) => d.date),
  Object.values(days[0]!.sites).map((s) => s.grid),
);
