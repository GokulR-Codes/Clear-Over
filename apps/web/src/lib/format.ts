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
  const idx = Math.round(((deg % 360) + 360) % 360 / 45) % 8;
  return dirs[idx] ?? 'N';
}
