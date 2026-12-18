import type { ActivityId } from '@cleanair/contracts';

export function moveItem(order: readonly ActivityId[], from: number, to: number): ActivityId[] {
  if (from === to || from < 0 || to < 0 || from >= order.length || to >= order.length) {
    return [...order];
  }
  const next = [...order];
  const [moved] = next.splice(from, 1);
  if (!moved) return [...order];
  next.splice(to, 0, moved);
  return next;
}

export function moveEarlier(order: readonly ActivityId[], id: ActivityId): ActivityId[] {
  const idx = order.indexOf(id);
  if (idx <= 0) return [...order];
  return moveItem(order, idx, idx - 1);
}

export function moveLater(order: readonly ActivityId[], id: ActivityId): ActivityId[] {
  const idx = order.indexOf(id);
  if (idx < 0 || idx >= order.length - 1) return [...order];
  return moveItem(order, idx, idx + 1);
}
