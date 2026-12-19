// Run against a production preview with both local services running.
import { chromium } from 'playwright';
import { writeFileSync, mkdirSync } from 'node:fs';
import { cpus, release } from 'node:os';
const root = '.local/clear-qa/';
mkdirSync(root, { recursive: true });
const url = process.env.PLANNER_URL ?? 'http://127.0.0.1:4173';
const browser = await chromium.launch({ channel: process.env.PW_CHANNEL || 'chrome' });
const report = { browser: browser.version(), cpu: cpus()[0].model, os: release(), profiles: [] };
try {
  for (const [name, width, height, downMbps, latency, cpu, first] of [
    ['broadband', 1440, 900, 20, 20, 1, true],
    ['return', 1440, 900, 20, 20, 1, false],
    ['mobile', 390, 844, 12, 40, 1, true],
    ['slow', 390, 844, 0.4, 400, 4, true],
  ]) {
    const ctx = await browser.newContext({
      viewport: { width, height },
      isMobile: width < 600,
      hasTouch: width < 600,
      deviceScaleFactor: width < 600 ? 2 : 1,
    });
    const page = await ctx.newPage();
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false,
      latency,
      downloadThroughput: downMbps * 125000,
      uploadThroughput: downMbps * 62500,
    });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
    const heap = async () => (await cdp.send('Runtime.getHeapUsage')).usedSize;
    const before = await heap();
    await page.addInitScript(
      ({ first }) => {
        if (!first) localStorage.setItem('co_intro_seen_v1', '1');
        window.measure = {};
        const time = (name) => {
          window.measure[name] ??= Math.round(performance.now());
        };
        document.addEventListener('playing', () => time('videoStart'), true);
        document.addEventListener('ended', () => time('videoEnd'), true);
        const observer = new MutationObserver(() => {
          if (document.querySelector('.intro-nav')) time('skipReady');
          const input = document.querySelector('#start-time-range');
          if (input) time('plannerMounted');
          if (input && !input.closest('[inert]')) {
            time('plannerAvailable');
            observer.disconnect();
          }
        });
        observer.observe(document, {
          subtree: true,
          childList: true,
          attributes: true,
          attributeFilter: ['inert'],
        });
      },
      { first },
    );
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 90000 });
    await page.waitForFunction(() => window.measure.plannerAvailable, undefined, { timeout: 90000 });
    await page.waitForTimeout(name === 'slow' ? 1500 : 2200);
    const timing = await page.evaluate(() => {
      const entries = [
        ...performance.getEntriesByType('navigation'),
        ...performance.getEntriesByType('resource'),
      ];
      return {
        ...window.measure,
        firstPaint: performance.getEntriesByName('first-paint')[0]?.startTime,
        firstContent: performance.getEntriesByName('first-contentful-paint')[0]?.startTime,
        measuredAt: Math.round(performance.now()),
        transferBytes: entries.reduce((s, r) => s + r.transferSize, 0),
        files: entries.map((e) => [new URL(e.name).pathname, e.transferSize]),
      };
    });
    const during = await heap();
    const sample = async (kind) =>
      page.evaluate(async (kind) => {
        const input = document.querySelector('#start-time-range');
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
        let frames = 0,
          changes = 0,
          prev = '',
          start = performance.now(),
          intervals = [],
          last = start;
        const marker = document.querySelector('.replay .seam-ball');
        const metric = document.querySelector('[data-start-clock]');
        return new Promise((resolve) => {
          function tick(now) {
            const elapsed = now - start;
            if (elapsed > 2600) {
              intervals.sort((a, b) => a - b);
              return resolve({
                rafFPS: +((1000 * frames) / elapsed).toFixed(1),
                updatedFPS: +((1000 * changes) / elapsed).toFixed(1),
                p95FrameMs: Math.round(intervals[Math.floor(intervals.length * 0.95)]),
              });
            }
            if (now >= last) intervals.push(now - last);
            last = now;
            frames++;
            const val = kind === 'rail' ? metric.textContent : marker.style.left;
            if (prev !== val) changes++;
            prev = val;
            if (kind === 'rail') {
              setter.call(input, String(360 + 5 * (frames % 145)));
              input.dispatchEvent(new Event('input', { bubbles: true }));
            }
            requestAnimationFrame(tick);
          }
          requestAnimationFrame(tick);
        });
      }, kind);
    const rail = await sample('rail');
    await page.getByRole('button', { name: 'Replay a recorded rise' }).click();
    await page.waitForFunction(() =>
      document.querySelector('.replay-readout')?.textContent.includes('Minute'),
    );
    const replay = await sample('replay');
    const after = await heap();
    const row = {
      name,
      width,
      height,
      downMbps,
      latency,
      cpu,
      first,
      ...timing,
      rail,
      replay,
      heapSamples: [before, during, after],
      addedJSHeapMB: +((Math.max(during, after) - before) / 1e6).toFixed(1),
    };
    report.profiles.push(row);
    writeFileSync(root + 'profile.json', JSON.stringify(report, null, 2));
    console.log({ ...row, files: undefined });
    await ctx.close();
  }
} finally {
  await browser.close();
}
