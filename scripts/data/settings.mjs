export const venues = [
  { id: 'st-johns', way: 389344289, station: 6975 },
  { id: 'chinnaswamy', way: 28126916, station: 6983 },
  { id: 'sarakki', way: 97948550, station: 5548 },
];
export const seasons = [
  ['2025-10-01', '2026-01-31'],
  ['2026-10-01', '2026-12-17'],
];
export const next = (date) => new Date(Date.parse(date + 'T00:00Z') + 86400000).toISOString().slice(0, 10);
export const archive = 'https://openaq-data-archive.s3.amazonaws.com/';
export const userAgent = 'CleanAirWindow/1.0 (Bengaluru cricket practice planner, research snapshot)';
export async function download(url, timeout = 30000) {
  const res = await fetch(url, {
    headers: { 'User-Agent': userAgent },
    signal: AbortSignal.timeout(timeout),
  });
  if (!res.ok) throw new Error(res.status + ' for ' + url);
  return res;
}
