import { z } from 'zod';
import { DAY_END_MINUTE, type Plan } from '@cleanair/contracts';
import { grounds } from '@cleanair/forecast';
import { RequestError } from './errors';

const groundField = z.string().min(1).max(40);
const ids = new Set(grounds.map((g) => g.id));
export function ground(value: unknown) {
  const id = groundField.parse(value);
  if (!ids.has(id)) throw new RequestError('NOT_FOUND', 'Ground not found.');
  return id;
}
export const dateSchema = z.string().date();
export function checkPlan(plan: Plan, starts?: number[]) {
  ground(plan.groundId);
  dateSchema.parse(plan.date);
  const duration = Object.values(plan.minutes).reduce((sum, m) => sum + m, 0);
  if (starts?.length === 0 || starts?.some((s) => s + duration > DAY_END_MINUTE)) {
    throw new RequestError('VALIDATION', 'Provide practice windows that end by midnight.');
  }
}

export const MAX_BODY = 16 * 1024;
export function parseBody(event: {
  body?: string;
  isBase64Encoded: boolean;
  headers: Record<string, string | undefined>;
}) {
  const type = Object.entries(event.headers).find(([k]) => k.toLowerCase() === 'content-type')?.[1];
  if (type !== undefined && type.split(';')[0]?.trim().toLowerCase() !== 'application/json') {
    throw new RequestError('VALIDATION', 'Use application/json.');
  }
  const raw = event.body ?? '';
  const tooLarge = new RequestError('VALIDATION', 'Request body exceeds 16 KiB.');
  if (raw.length > (event.isBase64Encoded ? 4 * Math.ceil(MAX_BODY / 3) : MAX_BODY)) throw tooLarge;
  const bytes = Buffer.from(raw, event.isBase64Encoded ? 'base64' : 'utf8');
  if (bytes.length > MAX_BODY) throw tooLarge;
  if (event.isBase64Encoded && bytes.toString('base64') !== raw) {
    throw new RequestError('VALIDATION', 'Invalid base64.');
  }
  try {
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)) as unknown;
  } catch {
    throw new RequestError('VALIDATION', 'A valid JSON body is required.');
  }
}
