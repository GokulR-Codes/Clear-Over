import type { Locator } from '@playwright/test';
import { expect, test } from './planner-fixture';

async function countCompositedRedPixels(canvas: Locator): Promise<number> {
  return canvas.evaluate(
    (el) =>
      new Promise<number>((resolve) => {
        if (!(el instanceof HTMLCanvasElement) || el.width === 0 || el.height === 0) return resolve(0);
        // Wait two animation frames so the browser compositor has run before sampling.
        requestAnimationFrame(() =>
          requestAnimationFrame(() => {
            const probe = document.createElement('canvas');
            probe.width = el.width;
            probe.height = el.height;
            const ctx = probe.getContext('2d');
            if (!ctx) return resolve(0);
            ctx.drawImage(el, 0, 0);
            const data = ctx.getImageData(0, 0, probe.width, probe.height).data;
            let red = 0;
            for (let i = 0; i < data.length; i += 4) {
              if (data[i + 3]! > 128 && data[i]! > data[i + 1]! + 20) red++;
            }
            resolve(red / (probe.width * probe.height));
          }),
        );
      }),
  );
}

test('the time marker paints a visible ball after compositing, survives resize, and falls back on context loss', async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem('co_intro_seen_v1', '1');
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const ball = page.locator('[data-rail-ball]');
  await expect(ball).toBeVisible();
  const webgl = await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2'));
  if (webgl) {
    const canvas = ball.locator('canvas');
    await expect(ball).toHaveAttribute('data-rail-ball', '3d');
    await expect(canvas).toBeVisible();
    // 1. Initial render after browser compositing
    expect(await countCompositedRedPixels(canvas)).toBeGreaterThan(0.2);

    // 2. After interacting and waiting for damping animation to settle
    await page.locator('#start-time-range').press('ArrowRight');
    await expect(page.locator('#start-time-range')).toHaveValue('845');
    await page.waitForTimeout(350);
    expect(await countCompositedRedPixels(canvas)).toBeGreaterThan(0.2);

    // 3. Survives responsive viewport resizes (768, 390, 360, 844x390)
    for (const [width, height] of [
      [768, 1024],
      [390, 844],
      [360, 800],
      [844, 390],
      [1440, 900],
    ] as const) {
      await page.setViewportSize({ width, height });
      await expect(canvas).toBeVisible();
      expect(await countCompositedRedPixels(canvas)).toBeGreaterThan(0.2);
    }

    // 4. Context loss falls back gracefully to 2D seam ball
    await canvas.evaluate((el) => {
      el.dispatchEvent(new Event('webglcontextlost', { cancelable: true }));
    });
  }
  await expect(ball.locator('.seam-ball')).toBeVisible();
  await page.locator('#start-time-range').press('ArrowRight');
  await expect(page.locator('#start-time-range')).toHaveValue(webgl ? '850' : '845');
});
