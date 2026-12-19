const oneDecimal = new Intl.NumberFormat('en-IN', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

const integer = new Intl.NumberFormat('en-IN', {
  maximumFractionDigits: 0,
});

// Engine values are already rounded half-up to 1 decimal place.
export function formatUg(value: number): string {
  return oneDecimal.format(value);
}

export function formatPm25(value: number): string {
  return oneDecimal.format(value);
}

export function formatPct(value: number): string {
  return `${oneDecimal.format(value)}%`;
}

export function formatMinutes(value: number): string {
  return `${integer.format(value)} min`;
}

export function formatQualityLabel(quality: 'simulated' | 'sensor-near' | 'sensor-far' | 'unknown'): string {
  if (quality === 'simulated') return 'Simulated';
  if (quality === 'sensor-near') return 'Sensor-near';
  if (quality === 'sensor-far') return 'Sensor-far';
  return 'Unknown';
}

export function windDirectionLabel(deg: number): string {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const idx = Math.round((((deg % 360) + 360) % 360) / 45) % 8;
  return dirs[idx] ?? 'N';
}

export const istClock = (minute: number) =>
  [Math.floor(minute / 60), minute % 60].map((n) => String(n).padStart(2, '0')).join(':');

const YMD_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const shortWeekdayFmt = new Intl.DateTimeFormat('en-IN', { weekday: 'short', timeZone: 'UTC' });
const longWeekdayFmt = new Intl.DateTimeFormat('en-IN', { weekday: 'long', timeZone: 'UTC' });
const dayMonthFmt = new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short', timeZone: 'UTC' });
const fullDateFmt = new Intl.DateTimeFormat('en-IN', {
  weekday: 'long',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

function utcFromYmd(ymd: string): Date | null {
  const m = YMD_RE.exec(ymd);
  if (!m) return null;
  return new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
}

export function addDaysYmd(ymd: string, deltaDays: number): string {
  const dt = utcFromYmd(ymd);
  if (!dt) return ymd;
  dt.setUTCDate(dt.getUTCDate() + deltaDays);
  return dt.toISOString().slice(0, 10);
}

export function formatDateHeader(ymd: string): {
  weekdayShort: string;
  weekdayLong: string;
  dayMonth: string;
  fullLabel: string;
} {
  const dt = utcFromYmd(ymd);
  if (!dt) return { weekdayShort: '', weekdayLong: '', dayMonth: ymd, fullLabel: ymd };
  return {
    weekdayShort: shortWeekdayFmt.format(dt).toUpperCase(),
    weekdayLong: longWeekdayFmt.format(dt),
    dayMonth: dayMonthFmt.format(dt),
    fullLabel: fullDateFmt.format(dt),
  };
}
