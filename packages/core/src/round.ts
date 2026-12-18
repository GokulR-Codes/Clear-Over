/**
 * Epsilon-safe round-half-up. Use ONLY at output edges, never mid-computation.
 * Naive `toFixed(1)` turns 217.35 into "217.3" (binary float is 217.34999…); this returns 217.4.
 * Negatives round symmetrically (half away from zero), so -217.35 -> -217.4.
 */
export function roundHalfUp(x: number, decimals: number): number {
  const f = 10 ** decimals;
  const a = Math.abs(x);
  const r = Math.floor(a * f + 0.5 + 1e-9) / f;
  const signed = x < 0 ? -r : r;
  return signed === 0 ? 0 : signed; // never return -0
}
