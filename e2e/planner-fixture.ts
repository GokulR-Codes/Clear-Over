import { readFileSync } from 'node:fs';
import { test as base, expect } from '@playwright/test';

const bundled = JSON.parse(readFileSync('packages/forecast/data/forecast.json', 'utf8'));
const today = '2026-12-20';
const forecasts = ['2026-12-19', today, '2026-12-21'].map((date) => ({ ...bundled.at(-1), date }));

export const test = base.extend({
  page: async ({ page, context }, use) => {
    const plans = new Map();
    await context.route('**/api/v1/**', async (route) => {
      const { pathname } = new URL(route.request().url());
      if (pathname.endsWith('/forecasts')) return route.fulfill({ json: forecasts });
      if (pathname.endsWith('/plans') && route.request().method() === 'POST') {
        const body = route.request().postDataJSON();
        const day = forecasts.find((item) => item.date === body.plan.date);
        const id = 'fixture' + String(plans.size).padStart(3, '0');
        const saved = { ...body, id, day };
        plans.set(id, saved);
        return route.fulfill({ status: 201, json: saved });
      }
      if (pathname.includes('/plans/')) {
        const saved = plans.get(pathname.split('/').at(-1));
        return route.fulfill(saved ? { json: saved } : { status: 404, json: {} });
      }
      if (pathname.endsWith('/compare'))
        return route.fulfill({ json: { decision: 'INDETERMINATE', reason: 'Fixture coverage unavailable.' } });
      return route.fulfill({ json: [] });
    });
    await context.addInitScript(() => {
      sessionStorage.setItem('co_captain_v1', JSON.stringify({
        name: 'Test captain', cityId: 'bengaluru', startMinute: 840, completed: true,
      }));
    });
    await page.clock.setFixedTime(new Date('2026-12-20T08:30:00Z'));
    await use(page);
  },
});
export { expect };
