// Real-time 2D Canvas version of the Clean Air / Clear Over 4.6s cricket delivery intro.
// Used as a zero-codec fallback when <video> cannot decode in embedded WebViews.
export function drawCricketSceneFrame(canvas: HTMLCanvasElement, t: number, portrait: boolean): void {
  const w = portrait ? 1080 : 1920;
  const h = portrait ? 1920 : 1080;
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;
  const c = canvas.getContext('2d');
  if (!c) return;

  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, w, h);

  const { sin, cos, PI } = Math;
  const tau = 2 * PI;
  const clamp = (x: number) => Math.min(1, Math.max(0, x));
  const ramp = (a: number, b: number) => clamp((t - a) / (b - a));
  const ease = (x: number) => x * x * (3 - 2 * x);
  const mix = (a: number, b: number, f: number) => a + (b - a) * f;
  const arc = (x: number, y: number, r: number, a: number, b: number): [number, number] => [
    x + r * cos(a),
    y + r * sin(a) + b,
  ];
  const ink = '#081522';
  const lime = '#ceff39';
  const ice = '#e4f2f4';
  const blue = '#3073da';
  const clay = '#9f5535';
  let seed = 782;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  function oval(x: number, y: number, rw: number, rh: number, color: string | CanvasGradient) {
    c!.fillStyle = color;
    c!.beginPath();
    c!.ellipse(x, y, rw, rh, 0, 0, tau);
    c!.fill();
  }
  function box(x: number, y: number, bw: number, bh: number, color: string | CanvasGradient) {
    c!.fillStyle = color;
    c!.fillRect(x, y, bw, bh);
  }
  function line(x: number, y: number, X: number, Y: number, lw: number, color: string) {
    c!.strokeStyle = color;
    c!.lineWidth = lw;
    c!.lineCap = 'round';
    c!.beginPath();
    c!.moveTo(x, y);
    c!.lineTo(X, Y);
    c!.stroke();
  }
  function poly(color: string | CanvasGradient, ...p: number[]) {
    c!.beginPath();
    for (let i = 0; i < p.length; i += 2) c!.lineTo(p[i]!, p[i + 1]!);
    c!.closePath();
    c!.fillStyle = color;
    c!.fill();
  }
  function glow(x: number, y: number, r: number, color: string) {
    const g = c!.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, 'transparent');
    oval(x, y, r, r, g);
  }
  function gradient(y: number, Y: number, ...colors: string[]) {
    const g = c!.createLinearGradient(0, y, 0, Y);
    colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
    return g;
  }
  function ball(x: number, y: number, r: number, angle: number) {
    c!.save();
    c!.translate(x, y);
    c!.rotate(angle);
    oval(0, 0, r + 0.8, r + 0.8, '#ffca8c');
    const g = c!.createRadialGradient(-r * 0.45, -r * 0.54, 0, 0, 0, r);
    ['#ffb185', '#f53221', '#b00d1c', '#4a1224'].forEach((v, i) => g.addColorStop(i / 3, v));
    oval(0, 0, r, r, g);
    for (const side of [-1, 0, 1]) {
      c!.strokeStyle = '#fff9dc';
      c!.lineWidth = r * 0.048;
      c!.setLineDash(side ? [r * 0.055, r * 0.05] : []);
      c!.beginPath();
      c!.moveTo(-r, 0);
      c!.bezierCurveTo(-r * 0.55, -r * 0.65 + side * r * 0.14, r * 0.55, r * 0.65 + side * r * 0.14, r, 0);
      c!.stroke();
    }
    c!.setLineDash([]);
    c!.restore();
  }
  function stadium() {
    box(-300, -280, 1600, 1040, gradient(-30, 410, '#040d21', '#15466c', '#ff955c'));
    for (let i = 0; i < 100; i++) oval(rand() * 1100, rand() * 300, rand(), 1, '#a4cdee');
    for (let x = -200; x < 1150; x += 22) {
      const sh = 30 + rand() * 67;
      box(x, 336 - sh, 24, sh, '#203747');
      for (let y = 0; y < sh - 10; y += 8) if (rand() < 0.65) box(x + 3, 341 - sh + y, 10, 2, '#efc980');
    }
    for (const x of [174, 802]) {
      c!.save();
      c!.translate(x, 140);
      c!.rotate(x < 500 ? -0.16 : 0.16);
      line(-12, 0, -12, 232, 5, ink);
      line(12, 0, 12, 232, 5, ink);
      for (let y = 15; y < 220; y += 23) line(-12, y, 12, y + 23, 3, ink);
      box(-69, -30, 138, 59, ink);
      for (let j = -2; j <= 2; j++) for (let i = -6; i <= 6; i++) oval(i * 10, j * 10, 4, 4, '#fffef4');
      glow(0, 0, 142, '#ccfaffb0');
      glow(0, 0, 68, '#ffffffdf');
      c!.restore();
    }
    for (let row = 0; row < 3; row++) {
      const y = 274 + row * 41;
      for (let i = -200; i < 1200; i += 5) {
        const Y = y - 0.00032 * (i - 500) ** 2;
        box(i, Y, 6, 224, ink);
        box(i, Y, 6, 3, '#7196a6');
        box(i, Y + 36, 6, 4, row === 2 ? lime : '#51bdde');
        for (let j = 0; j < 5; j++) {
          box(
            i + rand() * 3,
            Y + 9 + j * 5,
            2 + rand() * 1.4,
            3,
            ['#345275', '#79a7be', '#c5e6fe', '#43678b', '#ea9a66'][Math.floor(rand() * 5)]!,
          );
        }
      }
    }
    box(664, 322, 107, 97, '#c9dfe3');
    for (let i = 0; i < 11; i++) box(666 + i * 10, 323, 1, 93, '#a7c2ce');
    box(-250, 399, 1500, 400, gradient(399, 590, '#77ac63', '#306740', '#0d372d'));
    for (let i = 0; i < 16; i++) {
      poly('#002d3633', i * 80 - 160, 399, i * 80 - 120, 399, i * 212 - 992, 760, i * 212 - 1100, 760);
    }
    line(-200, 407, 1300, 407, 6, ice);
    for (let i = -200; i < 1300; i += 28) line(i, 407, i + 9, 407, 5, '#d63b35');
    poly(gradient(430, 600, '#917453', '#d0b480'), -200, 450, 1200, 450, 1350, 593, -300, 593);
    for (let i = 0; i < 950; i++) box(rand() * 1200, 452 + rand() * 138, rand() * 9, rand() * 2, '#543a2450');
    for (const x of [340, 699]) line(x, 450, x + 30, 583, 4, ice);
    line(562, 474, 830, 474, 3, ice);
    for (let i = 0; i < 3; i++) {
      const x = 696 + i * 8;
      line(x, 508, x, 360, 6, ink);
      line(x - 1, 508, x - 1, 360, 3, ice);
      line(x, 411, x, 380, 3, blue);
    }
    line(694, 356, 715, 356, 3, lime);
  }
  function limb(a: [number, number], b: [number, number], lw: number, color: string, light: string) {
    line(a[0], a[1], b[0], b[1], lw + 4, ink);
    line(a[0], a[1], b[0], b[1], lw, color);
    line(a[0] - lw * 0.32, a[1] - 2, b[0] - lw * 0.32, b[1] - 2, lw * 0.18, light);
  }
  function shoe(x: number, y: number, angle: number) {
    c!.save();
    c!.translate(x, y);
    c!.rotate(angle);
    poly(ink, -43, 9, -38, 0, -11, -12, 11, -10, 17, 13, -32, 16);
    poly(ice, -40, 8, -38, 3, -10, -9, 9, -8, 14, 8, -12, 11);
    poly(blue, -31, 3, 4, -6, -5, 4);
    line(-38, 12, 13, 11, 4, lime);
    c!.restore();
  }
  function head(x: number, y: number, isBatter: boolean) {
    c!.save();
    c!.translate(x, y);
    if (!isBatter) c!.scale(-0.9, 0.9);
    line(5, 15, 13, 42, 28, '#743420');
    poly('#492822', -23, -5, 21, -12, 26, 10, 11, 30, -13, 38, -21, 32);
    poly('#c48053', -21, 0, 8, -6, 1, 22, -12, 30, -20, 22, -28, 21);
    oval(-14, 9, 3, 2, ink);
    oval(0, -6, 31, 29, ink);
    if (isBatter) {
      oval(1, -8, 29, 25, '#12345b');
      poly(ink, -30, -3, -8, -24, 19, -27, 30, 1, 24, 21, 6, 22, 1, 1);
      line(-39, 0, 8, -3, 6, ink);
      line(-40, -3, 0, -6, 2, lime);
      line(11, 13, -35, 18, 3, ink);
      line(-35, 18, -30, 38, 3, ice);
      line(-30, 38, 14, 25, 3, ink);
      line(-33, 28, 11, 20, 2, ice);
      line(-28, 31, 12, 26, 2, ink);
      oval(14, 10, 9, 10, '#2057a0');
      oval(14, 10, 4, 4, ink);
      line(-21, -24, -5, -31, 3, '#8fd1ff');
    }
    c!.restore();
  }
  function batter(f: number) {
    const hx = 556 - 15 * f;
    const hy = 354 - 7 * f;
    const front: [number, number] = [409 + 32 * (1 - f), 501];
    const back: [number, number] = [628, 493];
    oval(541, 519, 197, 14, '#342e347a');
    limb([hx + 15, hy], [614, 418], 46, '#102e6c', blue);
    limb([614, 418], back, 34, '#14367d', blue);
    shoe(back[0], back[1], -0.32);
    limb([hx, hy], [457, 405], 50, '#1849a0', '#4285ef');
    limb([457, 405], front, 38, '#2154a1', '#5189fa');
    shoe(front[0], front[1], 0);
    for (const [x, y, a] of [
      [446, 406, 0.38],
      [604, 420, -0.18],
    ] as const) {
      c!.save();
      c!.translate(x, y);
      c!.rotate(a);
      poly(ink, -22, -14, 20, -14, 17, 89, -17, 89);
      poly(ice, -20, -12, 18, -12, 14, 86, -15, 86);
      for (let i = -12; i < 15; i += 6) line(i, 12, i * 0.78, 81, 3, '#8caac3');
      box(-19, -4, 36, 12, '#1849a0');
      box(-12, 0, 20, 3, lime);
      c!.restore();
    }
    const lean = 22 * (1 - f);
    const sx = 519 - lean;
    const sy = 249 - 10 * f;
    poly(ink, sx - 31, sy + 2, sx - 8, sy - 19, sx + 43, sy - 12, hx + 48, hy + 2, hx + 23, hy + 24, hx - 41, hy + 9);
    poly('#2160bd', sx - 27, sy + 3, sx + 8, sy - 15, sx + 38, sy - 8, hx + 41, hy, hx - 38, hy + 6);
    poly('#123379', sx + 4, sy, sx + 39, sy + 8, hx + 42, hy, hx - 29, hy + 7, hx + 7, hy - 17);
    poly('#4e98f5', sx - 25, sy + 8, sx + 21, sy + 10, hx - 18, hy - 39, hx - 31, hy - 21);
    line(sx + 30, sy - 6, hx + 38, hy - 6, 6, lime);
    line(hx - 33, hy + 7, hx + 35, hy + 1, 5, ink);
    head(sx - 6, sy - 44, true);
    const X = mix(434, 469, f);
    const Y = mix(319, 144, f);
    const a = mix(2.36, 6.02, f);
    const hand: [number, number] = [X, Y];
    const other = arc(X, Y, 22, a, 0);
    const elbow: [number, number] = [mix(465, 429, f), mix(308, 223, f)];
    limb([sx - 14, sy + 14], elbow, 29, '#1849a0', blue);
    limb(elbow, other, 20, clay, '#f9ac60');
    const near: [number, number] = [mix(531, 558, f), mix(321, 178, f)];
    limb([sx + 34, sy + 10], near, 35, '#214ba9', '#4187e9');
    limb(near, hand, 24, '#854628', '#e09450');
    c!.save();
    c!.translate(X, Y);
    c!.rotate(a);
    line(-19, 0, 64, 0, 12, ink);
    line(-16, 0, 62, 0, 8, lime);
    poly(ink, 46, -6, 72, -19, 193, -17, 198, 15, 71, 17, 46, 6);
    poly('#ffe6af', 46, -4, 72, -16, 191, -14, 194, 12, 72, 14, 46, 4);
    poly('#c3834a', 54, 3, 193, 6, 194, 12, 72, 14);
    box(82, -14, 54, 24, blue);
    box(90, -13, 7, 23, ice);
    box(103, -13, 5, 23, lime);
    line(149, -8, 183, -8, 1, '#bd8244');
    c!.restore();
    for (const [gx, gy] of [hand, other]) {
      oval(gx, gy, 17, 15, ink);
      oval(gx, gy, 15, 13, ice);
      for (let j = -1; j <= 1; j++) line(gx + j * 7, gy - 8, gx + j * 7 - 3, gy + 8, 3, '#80a9d2');
    }
  }
  function bowler() {
    const u = ramp(0.38, 1.21);
    const plant = ease(ramp(0.99, 1.2));
    const release = ease(ramp(1.16, 1.5));
    const x = 251 + u * 214 + release * 48;
    const y = 330 + 12 * cos(t * 23) * (1 - plant);
    const shoulder: [number, number] = [x - 11 + release * 55, y - 106];
    const step = sin((t - 0.43) * 14);
    oval(x, 520, 151, 11, '#211e2c88');
    for (const side of [-1, 1]) {
      const k = side * step;
      const knee: [number, number] = [x + mix(40 + 57 * k, side * 77, plant), y + mix(56 - k * 35, 72, plant)];
      const foot: [number, number] = [
        mix(x - 14 + 86 * k, side === 1 ? 577 : 345, plant),
        mix(489 - 80 * Math.max(0, -k), side === 1 ? 500 : 480 - release * 87, plant),
      ];
      limb([x, y], knee, 39, '#862234', '#f25236');
      limb(knee, foot, 30, '#75283c', '#f56448');
      c!.save();
      c!.translate(foot[0], foot[1]);
      c!.scale(-1, 1);
      shoe(0, 0, k * 0.35);
      c!.restore();
    }
    limb([x, y], shoulder, 74, '#da3428', '#ff793b');
    head(shoulder[0] + 9, shoulder[1] - 54, false);
    const a = mix(-2.95 + 0.5 * step, -0.01, release);
    const hand = arc(shoulder[0], shoulder[1], 160, a, 0);
    limb(shoulder, arc(shoulder[0], shoulder[1], 69, a, 0), 31, '#de422a', '#ff993d');
    limb(arc(shoulder[0], shoulder[1], 69, a, 0), hand, 19, clay, '#ffa553');
    const elbow: [number, number] = [x + 56, y - 75 - 80 * plant + release * 134];
    limb([shoulder[0] + 20, shoulder[1]], elbow, 30, '#972337', '#f96535');
    limb(elbow, [elbow[0] + 40, elbow[1] - 52 + release * 85], 21, clay, '#ffa553');
    if (t < 1.35) ball(hand[0], hand[1], 12, t * 7);
    else ball(554 + 1450 * (t - 1.35), 72 + 800 * (t - 1.35), 13, t * 24);
  }
  function six(x: number, y: number, size: number) {
    c!.save();
    c!.translate(x, y);
    c!.rotate(-0.09);
    c!.transform(1, 0, -0.16, 1, 0, 0);
    c!.font = `900 ${size}px Impact, "Arial Black", sans-serif`;
    c!.textAlign = 'center';
    c!.fillStyle = ink;
    c!.fillText('SIX', 4, 6);
    c!.fillStyle = lime;
    c!.fillText('SIX', 0, 0);
    c!.restore();
  }

  const sc = portrait ? 2.68 : 1.8;
  c.translate(w / 2, h / 2);
  c.scale(sc, sc);
  const cx = portrait
    ? t < 1.49
      ? 324 + 202 * ramp(0.45, 1.32)
      : t < 2.75
        ? 300 + 168 * ramp(1.6, 2.32)
        : 500
    : 500;
  c.translate(-cx, -300);

  if (t < 0.42) {
    stadium();
    box(-200, -200, 1400, 1000, '#041325b0');
    glow(500, 260, 370, '#417294a4');
    for (let i = 0; i < 3; i++) limb([387 + i * 65, 509], [359 + i * 65, 233], 59, clay, '#ed9b62');
    ball(500, 278, 150 + 20 * t, -0.44 + t * 0.5);
    limb([600, 451], [574, 354], 64, clay, '#df8546');
  } else if (t < 1.49) {
    stadium();
    bowler();
  } else if (t < 2.75) {
    stadium();
    const f = t < 2.2 ? -0.37 * (1 - ease(ramp(1.91, 2.2))) : ease(ramp(2.2, 2.61));
    batter(f);
    const pre = ramp(1.49, 1.65);
    const u = ramp(1.65, 2.2);
    const hit = ramp(2.2, 2.75);
    const bx = t < 1.65 ? mix(-58, 173, pre) : mix(173, 315, u * (2 - u)) - hit * hit * 617;
    const by = t < 1.65 ? mix(323, 488, pre * pre) : 488 - 58 * u - 93 * u * (1 - u) - hit * hit * 542;
    if (hit > 0) {
      for (let i = 0; i < 30; i++) {
        const a = rand() * tau;
        const r = rand() * 114 * hit;
        line(315 + cos(a) * r, 430 + sin(a) * r, 315 + cos(a) * r * 1.4, 430 + sin(a) * r * 1.4, 2, '#ffe8a9');
      }
    }
    if (t > 1.65 && t < 1.95) {
      for (let i = 0; i < 30; i++) {
        oval(167 + rand() * 80 * ramp(1.65, 1.95), 505 - rand() * 40 * sin(PI * ramp(1.65, 1.95)), 2, 1, '#ffdd9a');
      }
    }
    ball(bx, by, 14, t * 17);
  } else {
    const u = ramp(2.75, 3.56);
    const v = ease(ramp(3.77, 4.05));
    c.save();
    c.translate(500, 300);
    c.scale(1 + u * 0.35, 1 + u * 0.35);
    c.translate(-500, -284 + u * 54);
    stadium();
    c.restore();
    const rope = 385 + 315 * ease(ramp(3.02, 3.67));
    box(-200, rope - 26, 1400, 420, gradient(rope - 26, rope + 111, '#3d8051', '#113c30'));
    for (let i = -200; i < 1200; i += 60) line(i, rope, i + 60, rope, 12, i % 120 === 40 ? '#ff523c' : ice);
    const y = mix(476 - 358 * u - 540 * u * (1 - u), 300, v);
    const x = mix(384 + 211 * u, 500, v);
    if (t >= 3.54) six(470, 334, 165 * ease(ramp(3.54, 3.69)));
    ball(x, y, 12 + v * 55, t * 13);
  }
}
