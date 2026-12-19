import type { Ground, SimulationResult } from '@cleanair/contracts';
import { formatUg, istClock } from './format';

let fontsLoadedOnce = false;

export async function ticketFonts() {
  if (fontsLoadedOnce) return true;
  if (!document.fonts) return false;
  let timer = 0;
  try {
    const fonts = await Promise.race([
      Promise.all(
        ['800 60px "Barlow Condensed"', '600 30px "Space Grotesk"', '700 22px "JetBrains Mono"'].map((f) =>
          document.fonts.load(f, 'Clear Over'),
        ),
      ),
      new Promise<null>((resolve) => {
        timer = window.setTimeout(() => resolve(null), 1600);
      }),
    ]);
    if (!fonts || !fonts.every((f) => f.length)) return false;
    await Promise.race([document.fonts.ready, new Promise((r) => window.setTimeout(r, 350))]);
    fontsLoadedOnce = true;
    return true;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

export function ticketText(ground: Ground, sim: SimulationResult) {
  const e = sim.evidence;
  return {
    number: formatUg(sim.totalUg) + ' µg',
    ground: ground.name,
    date: sim.plan.date + '  /  ' + istClock(sim.startMinute) + ' IST',
    session: sim.totalMinutes + ' min  ·  ' + (sim.mode === 'quick' ? 'Quick' : 'Hour by hour'),
    source: e.source,
    station: e.stationName
      ? e.stationName + ' · ' + e.stationDistanceKm + ' km from the ground'
      : 'Regional grid · nearby grounds may share a forecast',
    caveat: 'Illustrative breathing rates. Conditions at the pitch may differ.',
    code: 'CO / ' + sim.plan.date.replaceAll('-', '') + ' / ' + istClock(sim.startMinute).replace(':', ''),
  };
}

// Draw once. The download encodes the actual preview pixels.
export function drawTicket(canvas: HTMLCanvasElement, text: ReturnType<typeof ticketText>, loaded: boolean) {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw Error('Canvas unavailable');
  canvas.width = 1200;
  canvas.height = 630;
  const ink = '#0b1a26',
    paper = '#f1f4e8',
    accent = '#beef41';
  const display = loaded ? '"Barlow Condensed"' : 'Arial',
    ui = loaded ? '"Space Grotesk"' : 'Arial',
    mono = loaded ? '"JetBrains Mono"' : 'monospace';
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, 1200, 630);
  ctx.fillStyle = ink;
  ctx.fillRect(0, 0, 1200, 112);
  ctx.fillStyle = accent;
  ctx.fillRect(878, 112, 322, 336);
  const print = (value: string, x: number, y: number, w: number, font: string, color = ink) => {
    ctx.fillStyle = color;
    ctx.font = font;
    ctx.fillText(value, x, y, w);
  };
  print('CLEAR OVER', 46, 79, 360, '800 68px ' + display, paper);
  print(text.code, 740, 70, 410, '700 27px ' + mono, accent);
  print('ESTIMATED PM2.5 INHALED', 50, 177, 790, '700 27px ' + mono);
  print(text.number, 44, 323, 792, '800 155px ' + display);
  print(text.ground, 50, 403, 785, '600 48px ' + ui);
  print(text.date.slice(0, 10), 915, 223, 253, '700 34px ' + mono);
  print(text.date.slice(-9), 915, 285, 253, '800 54px ' + display);
  print(text.session, 915, 358, 253, '600 29px ' + ui);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2;
  for (const y of [449, 457]) {
    ctx.beginPath();
    ctx.moveTo(35, y);
    ctx.lineTo(1165, y);
    ctx.stroke();
  }
  ctx.setLineDash([12, 10]);
  ctx.beginPath();
  ctx.moveTo(878, 112);
  ctx.lineTo(878, 446);
  ctx.stroke();
  for (const y of [112, 449]) {
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.arc(878, y, 15, 0, Math.PI * 2);
    ctx.fill();
  }
  print(text.source, 48, 507, 1100, '600 29px ' + ui);
  print(text.station, 48, 548, 1100, '600 25px ' + ui);
  print(text.caveat, 48, 598, 1100, '600 26px ' + ui);
}

export const renderShareCard = (canvas: HTMLCanvasElement) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
