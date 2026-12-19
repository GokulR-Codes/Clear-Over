import { ACTIVITIES, DEFAULT_ORDER, DEFAULT_START_MINUTE, type Plan } from '@cleanair/contracts/constants';
import { EngineError } from './errors';
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Default plan: 2 PM start, conventional order, 15/45/30/30. */
export function defaultPlan(groundId: string, date: string): Plan {
  if (typeof date !== 'string' || !DATE_RE.test(date)) throw new EngineError('VALIDATION', 'Date must look like 2026-12-19.');
  return {
    groundId, date, startMinute: DEFAULT_START_MINUTE, order: [...DEFAULT_ORDER],
    minutes: Object.fromEntries(ACTIVITIES.map((a) => [a.id, a.defaultMinutes])) as Plan['minutes'],
  };
}
