import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFile } from 'node:fs/promises';

const rail = (page: Page) => page.locator('#start-time-range');
const click = (p: Page, name: string) => p.getByRole('button', { name, exact: true }).click();
const activate = (p: Page, name: string) => p.getByRole('button', { name, exact: true }).press('Enter');
const mass = (p: Page) => p.getByTestId('kpi-total-ug');
async function enter(p: Page) {
  await p.addInitScript(() => localStorage.setItem('co_intro_seen_v1', '1'));
  await p.goto('/');
  await expect(mass(p)).toContainText('340.3');
}
test('first visit, opt in, Escape, return, Help replay and skip', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Skip intro' })).toBeVisible();
  await expect(page.locator('.co-intro video')).toHaveJSProperty('muted', true);
  await expect(page.locator('[inert]')).toHaveCount(1);
  await click(page, 'Enable sound');
  await page.keyboard.press('Escape');
  await expect(rail(page)).toBeFocused();
  expect(await page.evaluate(() => sessionStorage.getItem('co_intro_seen_v1'))).toBe('1');
  await page.reload();
  await expect(rail(page)).toBeVisible();
  await expect(page.locator('.co-intro')).toHaveCount(0);
  await click(page, 'Help');
  await click(page, 'Replay intro with sound');
  await click(page, 'Skip intro');
  await expect(rail(page)).toBeFocused();
});
test('reduced motion, presets, custom time, keyboard and midnight guard', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('video')).toHaveCount(0);
  await expect(mass(page)).toContainText('340.3');
  await expect(page.locator('[data-rail-ball]')).toHaveAttribute('data-rail-ball', 'css');
  await expect(page.getByLabel('Practice date and data source')).toHaveValue('2026-11-21');
  for (const [clock, light] of [
    ['06:00', 'dawn'],
    ['10:00', 'morning'],
    ['14:00', 'afternoon'],
    ['18:00', 'floodlights'],
  ]) {
    await click(page, clock);
    await expect(page.locator('.stadium')).toHaveAttribute('data-light', light);
    await expect(page.locator('.scores [aria-pressed=true]')).toContainText(clock);
  }
  await rail(page).press('ArrowRight');
  await expect(rail(page)).toHaveAttribute('aria-valuetext', /18:05 IST, .* micrograms/);
  await expect(page.locator('.scores [aria-pressed=true]')).toHaveCount(0);
  await rail(page).press('Home');
  await expect(rail(page)).toHaveValue('0');
  await rail(page).press('End');
  await expect(rail(page)).toHaveValue('1320');
  await activate(page, 'Increase Batting minutes');
  await expect(page.getByTestId('editor-total-minutes')).toContainText('120 min');
  await expect(page.locator('#drills')).toContainText('past midnight');
  await page.reload();
  await expect(rail(page)).toHaveValue('1320');
  await click(page, 'Reset plan');
  await expect(mass(page)).toContainText('340.3');
});
test('recorded rise resets training, supports pause, one-minute inspection and table', async ({ page }) => {
  await enter(page);
  await activate(page, 'Increase Batting minutes');
  await activate(page, 'Replay a recorded rise');
  await expect(mass(page)).toContainText('589.3');
  await expect(page.locator('.legend')).toContainText('260.0 µg');
  await expect(page.locator('.replay')).toContainText('+329.3 µg');
  await expect(page.locator('.method-note')).toContainText('50.25 to 225.5 µg/m³');
  const range = page.getByLabel('Replay minute');
  await range.press('Space');
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible();
  await range.press('Home');
  await range.press('ArrowRight');
  await expect(range).toHaveValue('1');
  await range.press('End');
  await expect(page.locator('.replay-readout')).toContainText('225.5');
  await page.getByText('View replay data').press('Enter');
  await expect(page.locator('.replay tbody tr')).toHaveCount(25);
  await page.getByTestId('mode-switch').press('Space');
  await expect(mass(page)).toContainText('260.0');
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
  await expect(mass(page)).toContainText('340.3');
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
  await click(page, '06:00');
  await activate(page, 'Save plan');
  await expect(page.getByText('Link ready', { exact: true })).toBeVisible();
  const url = await page.getByLabel('Saved plan link').inputValue();
  await activate(page, 'Copy link');
  await expect(page.locator('.ticket [role=status]')).toContainText(/Link copied|Clipboard blocked/);
  await png(page);
  const shared = await context.newPage();
  await shared.goto(url);
  await expect(shared.locator('.co-intro')).toHaveCount(0);
  await expect(shared.locator('.caw-shared-notice')).toContainText('original');
  await expect(mass(shared)).toContainText('676.6');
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
  await expect(mass(page)).toContainText('676.6');
  await page.unroute('**/api/v1/plans**');
  await page.goto('/p/Missing000');
  await expect(page.locator('.caw-shared-notice')).toContainText('expired');
  await expect(mass(page)).toContainText('676.6');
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
  await expect(page.getByText('Offline · saved data')).toBeVisible();
  await png(page);
  await expect(page.locator('.ticket [role=status]')).toContainText('system fonts');
});
test('blocked storage, audio and media failure recover to the planner', async ({ page }) => {
  await page.addInitScript(() => {
    for (const name of ['sessionStorage', 'localStorage'])
      Object.defineProperty(window, name, {
        get() {
          throw Error('blocked');
        },
      });
    Object.defineProperty(window, 'AudioContext', {
      value: class BlockedAudio {
        constructor() {
          document.documentElement.dataset.audioAttempted = 'true';
          throw new DOMException('Audio blocked', 'NotAllowedError');
        }
      },
    });
  });
  // Hold the video request until the blocked-audio state is observed, independent of driver latency.
  let release!: () => void;
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route('**/video/**', async (r) => {
    await held;
    await r.abort().catch(() => {});
  });
  await page.addInitScript(() => {
    const observe = new MutationObserver(() => {
      const optIn = document.querySelector<HTMLButtonElement>('.intro-nav button[aria-pressed]');
      if (!optIn) return;
      observe.disconnect();
      optIn.click();
      // Allow React to commit both the opt-in and rejection before sampling.
      const check = () => {
        if (!optIn.isConnected) return;
        if (
          document.documentElement.dataset.audioAttempted &&
          optIn.getAttribute('aria-pressed') === 'false'
        ) {
          document.documentElement.dataset.audioRetry = optIn.innerText;
        } else requestAnimationFrame(check);
      };
      requestAnimationFrame(() => requestAnimationFrame(check));
    });
    observe.observe(document, { childList: true, subtree: true });
  });
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  try {
    await expect(page.locator('html')).toHaveAttribute('data-audio-retry', 'Enable sound');
  } finally {
    release();
  }
  await expect(page.locator('.co-intro')).toHaveCount(0);
  await expect(mass(page)).toContainText('340.3');
});
test('recorded, historical, stale CAMS, same-duration Plan B and alternate venues', async ({ page }) => {
  await enter(page);
  await expect(page.getByTestId('model-total')).toBeVisible();
  await page.getByLabel('Plan B start').selectOption('840');
  await expect(page.getByTestId('plan-difference')).toContainText('same estimated mass');
  for (const id of ['chinnaswamy', 'sarakki', 'st-johns']) {
    await page.getByLabel('Practice ground').selectOption(id);
    await expect(page.locator('.caw-match')).toContainText('Same 120 minutes');
    await expect(page.locator('.caw-match')).toContainText('Hour by hour');
  }
  const forecast = page.locator('optgroup[label="CAMS forecasts"] option').first();
  await page.clock.setFixedTime(new Date('2027-01-10T00:00:00Z'));
  await page
    .getByLabel('Practice date and data source')
    .selectOption((await forecast.getAttribute('value')) as string);
  await expect(page.locator('.stale')).toContainText('Archived forecast');
  await expect(page.getByTestId('model-total')).toHaveCount(0);
  await expect(page.locator('.data-credit')).toContainText('CAMS');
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
    if (width < 768)
      expect(
        await page
          .locator('.scores')
          .evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').length),
      ).toBe(2);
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
