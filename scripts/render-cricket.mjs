// Run from the root with Playwright Chromium and FFmpeg installed.
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import { spawn, execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { drawFrame } from './cricket-scene.mjs';

const out = 'apps/web/public';
for (const dir of ['images/intro', 'video']) mkdirSync(out + '/' + dir, { recursive: true });
const ff = (args, input) =>
  execFileSync('ffmpeg', ['-v', 'error', '-y', ...args], { input, windowsHide: true });
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.setContent('<canvas></canvas>');
  for (const portrait of [false, true]) {
    const render = async (t, layer) =>
      Buffer.from(await page.evaluate(drawFrame, { t, portrait, layer }), 'base64');
    const tag = portrait ? 'portrait' : 'desktop';
    const still = out + '/images/intro/poster-' + tag;
    const poster = await render(0, 'poster');
    ff(['-i', 'pipe:0', '-q:v', '15', still + '.jpg'], poster);
    ff(['-i', 'pipe:0', '-quality', '78', still + '.webp'], poster);
    if (!portrait)
      for (const layer of ['ground', 'player']) {
        const data = await render(0, layer);
        ff(['-i', 'pipe:0', '-quality', '91', out + '/images/' + layer + '.webp'], data);
      }
    const encoder = spawn(
      'ffmpeg',
      [
        '-v',
        'error',
        '-y',
        '-f',
        'image2pipe',
        '-framerate',
        '24',
        '-i',
        'pipe:0',
        '-an',
        '-pix_fmt',
        'yuv420p',
        '-c:v',
        'libx264',
        '-profile:v',
        'high',
        '-crf',
        '23',
        '-movflags',
        '+faststart',
        out + '/video/delivery-' + tag + '.mp4',
      ],
      { stdio: ['pipe', 'ignore', 'inherit'], windowsHide: true },
    );
    const closed = once(encoder, 'close');
    for (let i = 0; i < 111; i++) {
      const data = await render(i / 24);
      if (!encoder.stdin.write(data)) await once(encoder.stdin, 'drain');
    }
    encoder.stdin.end();
    if ((await closed)[0]) throw Error('Encoding failed');
    console.log('Rendered ' + tag);
  }
} finally {
  await browser.close();
}
