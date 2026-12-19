import { ACTIVITY_IDS, type Plan } from '@cleanair/contracts/constants';

/** Minutes since local midnight -> "2:00 PM", "12:45 PM", "12:00 AM" (1440 -> "12:00 AM"). Pure integer maths, no Date. */
export function formatClock(minute: number): string {
  const total = Math.round(minute);
  const m = ((total % 1440) + 1440) % 1440;
  const h24 = Math.floor(m / 60);
  const mm = m % 60;
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${mm < 10 ? '0' : ''}${mm} ${h24 < 12 ? 'AM' : 'PM'}`;
}

/** Total training minutes in the plan. */
export function sessionMinutes(plan: Plan): number {
  let s = 0;
  for (const id of ACTIVITY_IDS) s += plan.minutes[id];
  return s;
}
