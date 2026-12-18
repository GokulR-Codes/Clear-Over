import model from '../data/model.json';
import { type Day } from './types';

type Tree = number | [number, number, number, Tree, Tree];
type Row = (number | null)[];
const trees = model.trees as unknown as Tree[][];
const origins: Record<string, Record<string, Row[]>> = model.origins;
const radii: Record<string, number> = model.radii;
export const replayDates = Object.keys(origins);

function leaf(node: Tree, x: Row): number {
  while (typeof node !== 'number') {
    const v = x[node[0]];
    // LightGBM maps missing values to zero for a split trained without missing values.
    const left = v == null || Number.isNaN(v) ? (node[2] === 2 ? 0 <= node[1] : node[2] === 1) : v <= node[1];
    node = left ? node[3] : node[4];
  }
  return node;
}

export function predict(row: Row) {
  if (row.length !== model.features.length) throw Error('Invalid feature width');
  return trees.map((forest) => forest.reduce<number>((sum, t) => sum + leaf(t, row), 0));
}

// Replay only held-out days using the 00 IST bin as the last observed value.
export function replay(day: Day, id: string) {
  const rows = origins[day.date]?.[id],
    radius = radii[id];
  if (day.kind !== 'recorded' || !rows || radius === undefined) return null;
  const first = day.sites[id]!.pm25[0]!;
  const values = [
    [first, first, first],
    ...rows.map((row) => {
      const q = predict(row).sort((a, b) => a - b);
      return [q[0]! - radius, q[1]!, q[2]! + radius];
    }),
  ];
  const curve = (j: number) =>
    values.map((row, h) => ({ minute: h * 60, pm25: Math.max(0, Math.min(1000, row[j]!)) }));
  return {
    groundId: id,
    date: day.date,
    method: 'lightgbm-quantile',
    modelVersion: model.version,
    p10: curve(0),
    p50: curve(1),
    p90: curve(2),
    calibration: { kind: 'distance-weighted-cqr', radiusAtTargetUg: radius },
  };
}
