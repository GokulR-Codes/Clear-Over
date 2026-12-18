export interface SiteDay {
  pm25: number[];
  // Ordered by hour, then temperature, RH, surface pressure, rain, wind speed, wind from, mixing height.
  weather: number[][];
  counts?: number[];
  observedAt?: string;
  grid?: number[];
}
export interface Day {
  kind: 'recorded' | 'forecast';
  date: string;
  fetchedAt: string;
  sites: Record<string, SiteDay>;
}
export const istDate = (ms = Date.now()) => new Date(ms + 19800000).toISOString().slice(0, 10);
export const nextDate = (date: string) => istDate(Date.parse(date + 'T00:00:00+05:30') + 86400000);
export const istStamp = (iso: string) =>
  new Date(Date.parse(iso) + 19800000).toISOString().replace('Z', '+05:30');
export function validateSite(site: SiteDay) {
  if (
    site.pm25.length !== 25 ||
    site.pm25.some((p) => !Number.isFinite(p) || p < 0) ||
    site.weather.length !== 25 ||
    site.weather.some(
      (w) =>
        w.length !== 7 ||
        !w.every(Number.isFinite) ||
        w[1]! < 0 ||
        w[1]! > 100 ||
        w[4]! < 0 ||
        w[5]! < 0 ||
        w[5]! > 360,
    )
  ) {
    throw Error('Incomplete PM2.5 or weather coverage');
  }
}
