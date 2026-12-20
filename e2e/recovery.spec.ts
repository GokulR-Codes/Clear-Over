import { test, expect } from './planner-fixture';

test('keyboard flow, equal totals and no improvement when only one drill remains', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const start = page.locator('#start-time-range');
  await expect(start).toBeFocused();
  await page.locator('.presets button[aria-pressed=true]').press('ArrowRight');
  await page.keyboard.press('Enter');
  await expect(start).toHaveValue('1080');
  for (const [id, steps] of [
    ['warmup', 3],
    ['running', 6],
    ['batting', 9],
  ] as const) {
    const decrease = page.getByTestId('schedule-chip-' + id).getByRole('button', { name: /Decrease/ });
    for (let i = 0; i < steps; i++) await decrease.press('Enter');
  }
  await page.getByTestId('find-lower-button').press('Enter');
  await expect(page.locator('.proposal')).toContainText('No better arrangement');
  const decrease = page.getByTestId('schedule-chip-fielding').getByRole('button', { name: /Decrease/ });
  for (let i = 0; i < 6; i++) await decrease.press('Enter');
  await expect(page.locator('#drills')).toContainText('No training minutes');
  await expect(page.getByTestId('find-lower-button')).toBeDisabled();
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await page.getByText('Reset plan').press('Enter');
  await expect(page.locator('#ticket canvas')).toHaveAttribute('aria-label', /14:00 IST/);
});

test('watchdog, failed save retry, pointer effects and cancellation', async ({ page }) => {
  // Record canvas fallback insertion independently of driver polling.
  await page.addInitScript(() => {
    // WebKit may stream media outside Playwright routing. Keep the element at HAVE_NOTHING.
    Object.defineProperty(HTMLVideoElement.prototype, 'src', { set() {} });
    HTMLVideoElement.prototype.play = () => new Promise<void>(() => {});
    const observer = new MutationObserver(() => {
      if (document.querySelector('[data-slot="canvas-delivery"]')) {
        document.documentElement.dataset.sawCanvas = 'true';
        observer.disconnect();
      }
    });
    observer.observe(document, { childList: true, subtree: true });
  });
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('html')).toHaveAttribute('data-saw-canvas', 'true');
  await expect(page.locator('#start-time-range')).toBeFocused();
  await page.locator('.presets button').first().hover();
  const fine = await page.evaluate(
    () =>
      matchMedia('(hover: hover) and (pointer: fine)').matches &&
      !document.documentElement.hasAttribute('data-low-fx'),
  );
  await expect(page.locator('.seam-cursor')).toBeVisible({ visible: fine });
  await page.locator('.presets button').first().click();
  const hold = page.locator('.co-hold-btn');
  await hold.hover();
  await page.mouse.down();
  await page.mouse.move(3, 3);
  await page.mouse.up();
  await expect(page.locator('#ticket canvas')).toHaveAttribute('aria-label', /06:00 IST/);
  await page.route('**/api/v1/plans?**', (r) => r.fulfill({ status: 503, body: '' }), { times: 1 });
  const save = page.getByRole('button', { name: 'Save plan' });
  await save.press('Enter');
  await expect(page.locator('.ticket [role=status]')).toContainText('could not save');
  await save.press('Enter');
  await expect(page.getByLabel('Saved plan link')).toHaveValue(/\/p\//);
  const ticket = page.locator('.ticket canvas');
  await ticket.hover({ position: { x: 10, y: 10 } });
  const rotated = await ticket.evaluate((el) => {
    for (const x of [40, 125])
      el.dispatchEvent(
        new PointerEvent('pointermove', { bubbles: true, clientX: x, clientY: x, pointerType: 'mouse' }),
      );
    return (el as HTMLElement).style.transform;
  });
  if (fine) expect(rotated).toContain('rotateY');
  else expect(rotated).toBe('');
  await expect.poll(() => ticket.evaluate((el) => (el as HTMLElement).style.transform)).toBe('');
});

test('loading skeleton, original snapshot and a separate local edit', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('co_intro_seen_v1', '1'));
  await page.goto('/');
  const saved = await page.evaluate(async () => {
    const response = await fetch('/api/v1/plans', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        plan: {
          groundId: 'st-johns', date: '2026-12-20', startMinute: 840,
          minutes: { warmup: 15, batting: 45, running: 30, fielding: 30 },
          order: ['warmup', 'running', 'batting', 'fielding'],
        },
        mode: 'quick',
      }),
    });
    if (!response.ok) throw Error('Fixture save failed.');
    return response.json();
  });
  saved.day.sites['st-johns'].pm25.fill(0);
  saved.totalUgAtSave = 0;
  let release!: () => void;
  const hold = new Promise<void>((r) => {
    release = r;
  });
  await page.route('**/api/v1/plans/' + saved.id, async (r) => {
    await hold;
    await r.fulfill({ json: saved });
  });
  await page.goto('/p/' + saved.id, { waitUntil: 'domcontentloaded' });
  try {
    await expect(page.locator('.shared-load')).toHaveAttribute('aria-busy', 'true');
  } finally {
    release();
  }
  await expect(page.locator('#ticket canvas')).toHaveAttribute('aria-label', /^0.0 µg/);
  await page.locator('#start-time-range').press('ArrowRight');
  await expect(page.locator('#ticket canvas')).not.toHaveAttribute('aria-label', /^0.0 µg/);
  await expect(page.locator('.caw-shared-notice')).toContainText('local copy');
});

test('reset after a render failure clears the saved edit and returns to the root', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('co_intro_seen_v1', '1'));
  await page.goto('/', { waitUntil: 'networkidle' });
  await page.locator('.presets button').first().press('Enter');
  await expect(page.locator('#ticket canvas')).toHaveAttribute('aria-label', /06:00 IST/);
  await expect(page.locator('[data-rail-ball]')).toBeVisible();
  await page.evaluate(() => {
    Object.defineProperty(Intl.NumberFormat.prototype, 'format', {
      get() {
        throw Error('Forced formatting error');
      },
    });
  });
  await page.locator('#start-time-range').focus();
  await page.keyboard.press('ArrowRight');
  const reset = page.getByRole('button', { name: 'Reset', exact: true });
  await expect(reset).toBeVisible();
  await reset.press('Enter');
  await expect(page.locator('#ticket canvas')).toHaveAttribute('aria-label', /14:00 IST/);
  await expect(page).toHaveURL('/');
});
