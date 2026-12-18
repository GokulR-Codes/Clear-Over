// Download only available station-days, including the midnight boundary.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { setTimeout as delay } from 'node:timers/promises';
import { venues, seasons, next, archive, download } from './settings.mjs';

const queue = [];
mkdirSync('.cache/openaq', { recursive: true });
for (const { station } of venues) {
  for (const year of [2025, 2026]) {
    const prefix = 'records/csv.gz/locationid=' + station + '/year=' + year + '/';
    const xml = await (await download(archive + '?list-type=2&prefix=' + prefix)).text();
    if (!xml.includes('<IsTruncated>false')) throw Error('Incomplete index');
    for (const [, key, day] of xml.matchAll(/<Key>([^<]*-(\d{8})\.csv\.gz)<\/Key>/g)) {
      const date = [day.slice(0, 4), day.slice(4, 6), day.slice(6)].join('-');
      if (!seasons.some(([a, b]) => date >= a && date <= next(b))) continue;
      const file = '.cache/openaq/' + key.split('/').pop();
      if (!existsSync(file)) queue.push({ key, file });
    }
  }
}
console.log('OpenAQ station files to fetch:', queue.length);
async function worker() {
  while (queue.length) {
    const { key, file } = queue.shift();
    for (let i = 0; i < 3; i++) {
      try {
        const bytes = Buffer.from(await (await download(archive + key)).arrayBuffer());
        if (!gunzipSync(bytes).toString().startsWith('"location_id"')) throw Error('Unexpected CSV format');
        writeFileSync(file, bytes);
        break;
      } catch (err) {
        if (i === 2) {
          console.error(key, err.message);
          process.exitCode = 1;
        } else await delay(1000 * (1 + i));
      }
    }
  }
}
await Promise.all(Array.from({ length: 6 }, worker));
console.log('Archive download finished');
