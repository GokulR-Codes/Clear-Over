import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import AxeBuilder from '@axe-core/playwright';
const baseURL = process.env.PLANNER_URL || 'http://127.0.0.1:4173';
const dir = '.local/clear-qa/';
mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({ channel: process.env.PW_CHANNEL || 'chrome' });
try {
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
  ]) {
    const viewport = { width, height };
    const context = await browser.newContext({
      baseURL,
      viewport,
      hasTouch: width === 390,
      isMobile: width === 390,
      recordVideo: width === 1440 ? { dir, size: viewport } : undefined,
    });
    const page = await context.newPage();
    page.setDefaultTimeout(14000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.stack ?? e.message));
    await page.addInitScript(() => {
      localStorage.setItem('co_intro_seen_v1', '1');
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...args) {
        window.audioStart = { when: args[1], clock: document.querySelector('video')?.currentTime };
        return start.apply(this, args);
      };
    });
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.waitForLoadState('networkidle');
    await page.getByRole('button', { name: 'Help' }).click();
    await page.getByRole('button', { name: 'Replay intro with sound' }).click();
    await page.waitForFunction(() => document.querySelector('video')?.currentTime >= 2.16);
    await page.screenshot({ path: dir + 'strike-' + width + '.png' });
    await page.waitForFunction(() => document.querySelector('video')?.currentTime >= 4.22);
    await page.screenshot({ path: dir + 'handoff-' + width + '.png' });
    await page.locator('.co-intro').waitFor({ state: 'detached' });
    const audio = await page.evaluate(() => window.audioStart);
    console.log('Opted in', width, audio);
    assert.ok(audio && Math.abs(audio.when - audio.clock) < 0.15);
    await page.waitForTimeout(350);
    await page.screenshot({ path: dir + 'planner-' + width + '.png' });
    await page.getByText('Replay a recorded rise').click();
    await page.waitForTimeout(5300);
    await page.screenshot({ path: dir + 'replay-' + width + '.png' });
    await page.getByRole('button', { name: 'Play', exact: true }).waitFor();
    await page.locator('#drills').scrollIntoViewIfNeeded();
    await page.screenshot({ path: dir + 'lineup-' + width + '.png' });
    const download = page.waitForEvent('download');
    await page.getByText('Download PNG').click();
    await (await download).saveAs(dir + 'ticket-' + width + '.png');
    await page.screenshot({ path: dir + 'share-' + width + '.png' });
    if (width === 390) {
      const { violations } = await new AxeBuilder({ page }).analyze();
      writeFileSync(dir + 'mobile-axe.json', JSON.stringify(violations, null, 2));
      console.log(
        'Mobile axe',
        violations.map((v) => [v.id, v.nodes.length]),
      );
    }
    const video = page.video();
    await context.close();
    if (video) await video.saveAs(dir + 'walkthrough.webm');
    assert.deepEqual(errors, []);
  }
} finally {
  await browser.close();
}
