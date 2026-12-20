import type { Page } from '@playwright/test';
import { test, expect } from './planner-fixture';
import AxeBuilder from '@axe-core/playwright';
import { readFile } from 'node:fs/promises';

const rail = (page: Page) => page.locator('#start-time-range');
const click = (p: Page, name: string) => p.getByRole('button', { name, exact: true }).click();
const activate = (p: Page, name: string) => p.getByRole('button', { name, exact: true }).press('Enter');
const mass = (p: Page) => p.locator('#ticket canvas');
async function enter(p: Page) {
  await p.addInitScript(() => localStorage.setItem('co_intro_seen_v1', '1'));
  await p.goto('/');
  await expect(mass(p)).toHaveAttribute('aria-label', /14:00 IST/);
}
test('silent first visit, Escape, and replay from Help', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.co-intro video')).toHaveJSProperty('muted', true);
  await expect(page.locator('[inert]')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(rail(page)).toBeFocused();
  expect(await page.evaluate(() => sessionStorage.getItem('co_intro_seen_v1'))).toBe('1');
  await page.reload();
  await expect(rail(page)).toBeVisible();
  await expect(page.locator('.co-intro')).toHaveCount(0);
  await click(page, 'Help');
  await click(page, 'Replay intro');
  await expect(page.locator('.co-intro')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(rail(page)).toBeFocused();
});
test('reduced motion, presets, custom time, keyboard and midnight guard', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('video')).toHaveCount(0);
  await expect(mass(page)).toHaveAttribute('aria-label', /14:00 IST/);
  await expect(page.locator('[data-rail-ball]')).toHaveAttribute('data-rail-ball', 'css');
  await expect(page.locator('[data-date-card="2026-12-20"]')).toHaveAttribute('aria-pressed', 'true');
  for (const clock of ['06:00', '10:00', '14:00', '18:00']) {
    await click(page, clock);
    await expect(page.locator('.presets [aria-pressed=true]')).toContainText(clock);
  }
  await rail(page).press('ArrowRight');
  await expect(rail(page)).toHaveAttribute('aria-valuetext', /18:05 IST, .* micrograms/);
  await expect(page.locator('.presets [aria-pressed=true]')).toHaveCount(0);
  await rail(page).press('Home');
  await expect(rail(page)).toHaveValue('0');
  await rail(page).press('End');
  await expect(rail(page)).toHaveValue('1320');
  await activate(page, 'Increase Batting minutes');
  await expect(page.getByTestId('editor-total-minutes')).toContainText('120 min');
  await expect(page.locator('#drills')).toContainText('past midnight');
  await page.reload();
  await expect(rail(page)).toHaveValue('1320');
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await click(page, 'Reset plan');
  await expect(mass(page)).toHaveAttribute('aria-label', /14:00 IST/);
});
test('ground, date, evidence, and cleaner start follow the active plan', async ({ page }) => {
  await enter(page);
  const dates = page.getByRole('region', { name: 'Practice dates' });
  await expect(dates.getByRole('button')).toHaveCount(2);
  await expect(dates).not.toContainText(/forecast|model|archive|blackout/i);
  await page.locator('[data-date-card="2026-12-21"]').click();
  await page.locator('[data-venue-id="sarakki"]').click();
  await click(page, '06:00');
  await expect(mass(page)).toHaveAttribute('aria-label', /Sarakki.*21 Dec 2026.*06:00 IST/);
  await expect(page.locator('.sgd-dose-chart li')).toHaveCount(3);
  const cleaner = page.getByRole('button', { name: /^Jump to \d/ });
  await expect(cleaner).toBeVisible();
  const cleanTime = (await cleaner.innerText()).match(/\d{2}:\d{2}/)![0];
  await cleaner.click();
  await expect(mass(page)).toHaveAttribute('aria-label', new RegExp(cleanTime + ' IST'));
  await page.getByRole('button', { name: 'Show evidence' }).click();
  await expect(page.getByRole('region', { name: 'What drives the result' })).toContainText('Sarakki');
  await expect(page.getByRole('region', { name: 'Around the ground' })).toContainText('Sarakki');
});
test('Patna evidence explains a shared lowest estimate and a worse alternative', async ({ page }) => {
  const site = (dose: number, grid: number[]) => ({
    pm25: Array(25).fill(dose / 5.175),
    weather: Array(25).fill([24, 55, 1013, 0, 7, 90, 350]),
    grid,
  });
  await page.route('**/api/v1/india/forecasts?city=patna', (route) =>
    route.fulfill({ json: {
      cityId: 'patna',
      days: [{ date: '2026-12-20', kind: 'forecast', fetchedAt: '2026-12-20T08:00:00Z', sites: {
        'pat-moinul': site(443.6, [25.6, 85.2]),
        'pat-urja': site(443.6, [25.6, 85.2]),
        'pat-rajgir': site(486.2, [25.2, 85.6]),
      } }],
    } }),
  );
  await enter(page);
  await click(page, 'Change city / UT');
  await page.getByRole('searchbox').fill('Patna');
  await page.getByRole('button', { name: /^Patna/ }).click();

  const brief = page.getByRole('article', { name: 'Why keep Moin-ul-Haq Stadium?' });
  const proof = brief.getByRole('region', { name: 'The evidence behind the call' });
  await expect(proof).toContainText('shares a CAMS grid cell with Urja Stadium');
  await expect(proof).toContainText('42.6 µg (8.8%) less');
  await proof.getByText('How we calculated it, and what we tested').click();
  await expect(proof.getByText('40.64 to 29.92 µg/m³')).toBeVisible();
  await expect(proof.getByRole('listitem')).toHaveCount(4);
  await expect(page.getByText('★ Preferred')).toHaveCount(0);

  await page.locator('[data-venue-id="pat-rajgir"]').click();
  const switchBrief = page.getByRole('article', { name: 'Why switch to Moin-ul-Haq Stadium?' });
  await expect(switchBrief).toContainText('42.6 µg');
  const chart = page.locator('.sgd-dose-chart');
  await expect(chart.locator('.ground-bar-value')).toHaveText(['443.6 µg', '443.6 µg', '486.2 µg']);
  await expect(chart.locator('[data-ground="pat-rajgir"]')).toContainText('Selected');
  await expect(chart.locator('[data-ground="pat-moinul"]')).toContainText('Suggested');

  await switchBrief.getByRole('button', { name: 'Choose the lower-dose ground' }).click();
  await expect(brief).toBeVisible();
  await expect(chart.locator('.ground-bar-value')).toHaveText(['443.6 µg', '443.6 µg', '486.2 µg']);
  await expect(chart.locator('[data-ground="pat-rajgir"]')).toContainText('Before switch');
  await expect(chart.locator('[data-ground="pat-moinul"]')).toContainText('After switch');
  await expect(chart.locator('[data-ground="pat-urja"]')).toContainText('Lowest group');
  await expect(brief.getByRole('status', { name: 'What changed when you switched' })).toContainText('42.6 µg less');

  await click(page, '06:00');
  await expect(chart.locator('.ground-bar-value')).toHaveCount(3);
  await expect(chart.getByText('Before switch')).toHaveCount(0);
});
test('lineup movement, warm-up lock, optimization, apply, undo and hold alternative', async ({ page }) => {
  await enter(page);
  await page.getByTestId('move-later-warmup').press('Enter');
  const first = page.locator('.drill').first();
  await expect(first).toContainText('Running');
  await page.getByLabel('Keep warm-up first').press('Space');
  await expect(first).toContainText('Warm');
  await expect(page.getByTestId('move-later-warmup')).toBeDisabled();
  await page.getByRole('button', { name: 'Drag to reorder Running' }).press('Alt+ArrowDown');
  await expect(page.locator('.drill').nth(1)).toContainText('Batting');
  await activate(page, 'Increase Batting minutes');
  await page.getByLabel('Include other start times').press('Space');
  await activate(page, 'Find better order');
  await expect(page.locator('.proposal')).toContainText('125 min');
  await activate(page, 'Apply new order');
  await expect(first).toContainText('Warm');
  await activate(page, 'Undo');
  await expect(rail(page)).toHaveValue('840');
  await expect(page.getByTestId('editor-total-minutes')).toContainText('125 min');
  await page.locator('.co-hold-btn').press('Enter');
  await activate(page, 'Cancel');
  await page.locator('.co-hold-btn').press('Enter');
  await activate(page, 'Confirm');
  await expect(mass(page)).toHaveAttribute('aria-label', /14:00 IST/);
});
async function png(page: Page) {
  const download = page.waitForEvent('download');
  await activate(page, 'Download PNG');
  const data = await readFile(await (await download).path());
  expect([data.readUInt32BE(16), data.readUInt32BE(20)]).toEqual([1200, 630]);
  expect(data.length).toBeGreaterThan(16000);
}
test('save, copy or manual fallback, reopen in fresh tab, edit a local copy, PNG', async ({
  page,
  context,
}) => {
  await enter(page);
  await page.locator('[data-date-card="2026-12-21"]').click();
  await page.locator('[data-venue-id="sarakki"]').click();
  await click(page, '06:00');
  await activate(page, 'Increase Batting minutes');
  await expect(mass(page)).toHaveAttribute(
    'aria-label', /Sarakki Pitch.*Monday, 21 Dec 2026.*06:00 IST.*Whole squad, assemble for 125 minutes.*Batting, 06:45–07:35 IST, 50 min/,
  );
  await activate(page, 'Save plan');
  await expect(page.getByText('Link ready', { exact: true })).toBeVisible();
  const url = await page.getByLabel('Saved plan link').inputValue();
  await activate(page, 'Copy link');
  await expect(page.locator('.ticket [role=status]')).toContainText(/Link copied|Clipboard blocked/);
  await png(page);
  const shared = await context.newPage();
  await shared.clock.setFixedTime(new Date('2026-12-20T08:30:00Z'));
  await shared.goto(url);
  await expect(shared.locator('.co-intro')).toHaveCount(0);
  await expect(shared.locator('.caw-shared-notice')).toContainText('original');
  await expect(mass(shared)).toHaveAttribute('aria-label', /06:00 IST/);
  await rail(shared).press('ArrowRight');
  await expect(shared.locator('.caw-shared-notice')).toContainText('local copy');
  await expect(shared).toHaveURL(/\/$/);
});
test('failed save and expired link leave local plan intact, offline font fallback exports', async ({
  page,
}) => {
  await enter(page);
  await click(page, '06:00');
  await page.route('**/api/v1/plans**', (r) =>
    r.fulfill({ status: 500, contentType: 'application/json', body: '{}' }),
  );
  await click(page, 'Save plan');
  await expect(page.locator('.ticket [role=status]')).toContainText('could not save');
  await expect(mass(page)).toHaveAttribute('aria-label', /06:00 IST/);
  await page.unroute('**/api/v1/plans**');
  await page.goto('/p/Missing000');
  await expect(page.locator('.caw-shared-notice')).toContainText('expired');
  await expect(mass(page)).toHaveAttribute('aria-label', /06:00 IST/);
  await page.route('**/api/**', (r) => r.abort());
  await page.addInitScript(() => {
    Object.defineProperty(document, 'fonts', {
      value: {
        load: async () => {
          throw Error('offline');
        },
      },
    });
  });
  await page.reload();
  await expect(page.getByText('Offline', { exact: true })).toBeVisible();
  await png(page);
  await expect(page.locator('.ticket [role=status]')).toContainText('system fonts');
});
test('media failure recovers to the planner without requesting audio', async ({ page }) => {
  const audio: string[] = [];
  page.on('request', (request) => { if (request.url().includes('/audio/')) audio.push(request.url()); });
  await page.route('**/video/**', (route) => route.abort());
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect(rail(page)).toBeVisible();
  await expect(page.locator('.co-intro')).toHaveCount(0);
  expect(audio).toEqual([]);
});
test('layouts, orientation, sticky summary and zoom reflow preserve custom time', async ({
  page,
}, testInfo) => {
  await enter(page);
  await rail(page).press('ArrowRight');
  for (const [width, height] of [
    [360, 800],
    [390, 844],
    [768, 1024],
    [1280, 720],
    [1440, 900],
    [844, 390],
    [640, 360],
  ]) {
    await page.setViewportSize({ width, height });
    await expect(rail(page)).toHaveValue('845');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    if (width === 390 || width === 1440) {
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
      await page.screenshot({ path: '.local/clear-qa/' + testInfo.project.name + '-' + width + '.png' });
      await page.evaluate(() => window.scrollTo({ top: 1100, behavior: 'instant' }));
      await expect(page.locator('.header-summary')).toContainText('14:05');
      if (width === 390) await page.getByText('Jump to setup').click();
    }
  }
});
test('accessibility, lighting states, WebGL loss and handle drag', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Chromium accessibility and graphics probe');
  await enter(page);
  for (const clock of ['06:00', '10:00', '14:00', '18:00']) {
    await click(page, clock);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((v) => [v.id, v.nodes.map((n) => n.target)])).toEqual([]);
  }
  const handle = page.getByRole('button', { name: 'Drag to reorder Running' });
  await handle.scrollIntoViewIfNeeded();
  const a = await handle.boundingBox(),
    b = await page.getByRole('button', { name: 'Drag to reorder Batting' }).boundingBox();
  await page.mouse.move(a!.x + 15, a!.y + 15);
  await page.mouse.down();
  await page.mouse.move(b!.x + 15, b!.y + 15, { steps: 10 });
  await page.mouse.up();
  await expect(page.locator('.drill').nth(1)).toContainText('Batting');
  const ball = page.locator('[data-rail-ball]');
  if ((await ball.getAttribute('data-rail-ball')) === '3d') {
    await ball
      .locator('canvas')
      .evaluate((c) =>
        (c as HTMLCanvasElement).getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext(),
      );
    await expect(ball).toHaveAttribute('data-rail-ball', 'css');
  }
});
