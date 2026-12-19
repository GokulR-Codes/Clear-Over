// Run from the root with Playwright Chromium and FFmpeg installed.
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import { spawn, execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { drawFrame } from './cricket-scene.mjs';

const out = 'apps/web/public';
for (const dir of ['images/intro', 'video', 'audio']) mkdirSync(out + '/' + dir, { recursive: true });
const ff = (args, input) =>
  execFileSync('ffmpeg', ['-v', 'error', '-y', ...args], { input, windowsHide: true });
// Deterministic band-limited crowd, pitched impacts, leather bounce and willow transient.
let seed = 162,
  bass = 0,
  hiss = 0;
const wave = new Float32Array(48000 * 4.6);
for (let i = 0; i < wave.length; i++) {
  const t = i / 48000,
    n = (2 * (seed = (seed * 16807) % 2147483647)) / 2147483647 - 1;
  bass += (n - bass) * 0.1;
  hiss += (n - hiss) * 0.39;
  const sine = (hz, d = t) => Math.sin(2 * Math.PI * d * hz);
  const swell = Math.min(1, Math.max(0, (t - 2.34) * 1.45)) * Math.min(1, Math.max(0, (4.39 - t) * 2.4));
  let s = (hiss - bass) * (0.16 + swell * 0.64) * Math.min(1, t * 10, Math.max(0, 4.37 - t) * 5);
  for (let j = 0; j < 38; j++) s += 0.004 * swell * sine(344 + j * 11 + 2 * sine(0.2 + j * 0.01));
  for (const [at, pitch, decay, amp] of [
    [0.61, 84, 24, 0.24],
    [0.9, 78, 25, 0.5],
    [1.2, 86, 30, 0.55],
    [1.65, 147, 41, 0.47],
    [2.2, 418, 21, 0.92],
    [2.209, 1160, 49, 0.3],
    [3.58, 211, 65, 0.46],
    [4.48, 960, 80, 0.25],
  ]) {
    const d = t - at;
    if (d >= 0)
      s +=
        amp *
        (0.58 * sine(pitch, d) + 0.21 * sine(pitch * 2.16, d) + n * 0.67 * Math.exp(-d * 98)) *
        Math.exp(-d * decay);
  }
  for (const at of [1.49, 2.72, 4]) s += bass * 0.32 * Math.exp(-((t - at) ** 2) * 60);
  wave[i] = Math.tanh(s);
}
ff(
  ['-f', 'f32le', '-ar', '48000', '-ac', '1', '-i', 'pipe:0', '-b:a', '128k', out + '/audio/delivery.mp3'],
  Buffer.from(wave.buffer),
);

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
