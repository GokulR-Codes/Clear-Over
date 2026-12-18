import { randomBytes } from 'node:crypto';
import type { SavedPlan, SavePlanRequest } from '@cleanair/contracts';
import { simulate } from './engine';
import { RequestError } from './errors';
import { seriesFor, type Day } from '@cleanair/forecast';
import { getDay } from './evidence-service';
import { store } from './store';
import { epochSeconds, nowIST } from './time';

const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
function planId(): string {
  let id = '';
  while (id.length < 10) {
    for (const byte of randomBytes(16)) {
      if (byte >= 248) continue; // Four complete groups of 62.
      id += alphabet[byte % alphabet.length];
      if (id.length === 10) return id;
    }
  }
  return id;
}

export async function savePlan(
  { plan, mode, label }: SavePlanRequest,
  generate = planId,
  expected?: string,
): Promise<SavedPlan & { day: Day }> {
  const day = await getDay(plan.date);
  if (expected && day.fetchedAt !== expected)
    throw new RequestError('VALIDATION', 'Data updated. Reload before saving.');
  const series = seriesFor(plan.groundId, day);
  const totalUgAtSave = simulate(plan, series, mode).totalUg;
  const createdAt = nowIST();
  for (let attempt = 0; attempt < 4; attempt++) {
    const id = generate();
    const saved = { id, plan, mode, day, label: label || null, totalUgAtSave, createdAt };
    if (
      await store.put(
        { PK: 'PLAN#' + id, SK: 'PLAN', saved, ttl: epochSeconds() + 90 * 86400 },
        { ifNotExists: true },
      )
    )
      return saved;
  }
  throw new Error('Plan id collision limit reached');
}

export async function readPlan(id: string): Promise<SavedPlan & { day: Day }> {
  if (!/^[A-Za-z0-9]{10}$/.test(id)) throw new RequestError('VALIDATION', 'Invalid plan id.');
  const row = await store.get('PLAN#' + id, 'PLAN');
  if (!row?.saved) throw new RequestError('NOT_FOUND', 'Plan not found.');
  return row.saved;
}
