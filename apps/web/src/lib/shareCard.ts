import type { Ground, SimulationResult } from '@cleanair/contracts';
import { formatDateHeader, formatUg, istClock } from './format';

let fontsLoadedOnce = false;

export async function ticketFonts() {
  if (fontsLoadedOnce) return true;
  if (!document.fonts) return false;
  let timer = 0;
  try {
    const fonts = await Promise.race([
      Promise.all(
        ['800 60px "Barlow Condensed"', '600 30px "Space Grotesk"', '700 24px "JetBrains Mono"'].map((f) =>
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

export function ticketText(ground: Pick<Ground, 'name'>, sim: SimulationResult) {
  return {
    number: formatUg(sim.totalUg) + ' µg',
    ground: ground.name,
    date: formatDateHeader(sim.plan.date).fullLabel,
    time: istClock(sim.startMinute) + ' IST',
    invite: sim.totalMinutes > 0
      ? 'Whole squad, assemble for ' + sim.totalMinutes + ' minutes. Apparently the stumps won’t set themselves.'
      : 'Whole squad, stand by. We’ve scheduled zero drills. Bold strategy.',
    drills: sim.activities.map((drill) => ({
      name: drill.label,
      time: istClock(drill.startMinute) + '–' + istClock(drill.endMinute),
      duration: drill.minutes + ' min',
      dose: formatUg(drill.inhaledUg) + ' µg',
    })),
  };
}

// The preview and PNG use the same renderer and the same selected-session data.
export function drawTicket(canvas: HTMLCanvasElement, text: ReturnType<typeof ticketText>, loaded: boolean) {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw Error('Canvas unavailable');
  canvas.width = 1200;
  canvas.height = 630;
  const ink = '#0b1a26';
  const paper = '#f1f4e8';
  const accent = '#beef41';
  const display = loaded ? '"Barlow Condensed"' : 'Arial';
  const ui = loaded ? '"Space Grotesk"' : 'Arial';
  const mono = loaded ? '"JetBrains Mono"' : 'monospace';

  const fill = (color: string, x: number, y: number, width: number, height: number) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, width, height);
  };
  const print = (value: string, x: number, y: number, width: number, font: string, color = ink) => {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.fillText(value, x, y, width);
  };

  fill(paper, 0, 0, 1200, 630);
  fill(ink, 0, 0, 1200, 213);
  fill(accent, 824, 35, 328, 143);
  fill('#e2ebd7', 0, 213, 1200, 92);

  const venueFont = '800 53px ' + display;
  ctx.font = venueFont;
  let firstLine = '';
  const remaining = text.ground.split(' ');
  while (remaining.length > 0) {
    const candidate = firstLine ? firstLine + ' ' + remaining[0] : remaining[0]!;
    if (firstLine && ctx.measureText(candidate).width > 728) break;
    firstLine = candidate;
    remaining.shift();
  }
  if (remaining.length > 0) {
    print(firstLine, 48, 76, 728, venueFont, paper);
    print(remaining.join(' '), 48, 128, 728, venueFont, paper);
  } else {
    print(firstLine, 48, 101, 728, venueFont, paper);
  }
  print(text.date + '  ·  ' + text.time, 48, 175, 728, '700 27px ' + mono, paper);
  print('ESTIMATED PM2.5 INHALED', 850, 79, 276, '700 22px ' + mono);
  print(text.number, 848, 148, 276, '800 76px ' + display);
  print(text.invite, 48, 269, 1104, '700 29px ' + ui);

  print('Training lineup', 48, 352, 1104, '800 39px ' + display);
  if (text.drills.length === 0) {
    print('No drills scheduled.', 48, 410, 1104, '600 28px ' + ui);
    return;
  }

  const columns = [
    { key: 'name', label: 'DRILL', x: 64, width: 326 },
    { key: 'time', label: 'TIME (IST)', x: 410, width: 258 },
    { key: 'duration', label: 'DURATION', x: 700, width: 176 },
    { key: 'dose', label: 'PM2.5 INHALED', x: 906, width: 230 },
  ] as const;
  fill(ink, 48, 370, 1104, 42);
  for (const col of columns) {
    print(col.label, col.x, 398, col.width, '700 21px ' + mono, paper);
  }
  text.drills.forEach((drill, index) => {
    const top = 412 + index * 47;
    if (index % 2 === 0) fill('#e5ebe0', 48, top, 1104, 47);
    for (const col of columns) {
      print(drill[col.key], col.x, top + 32, col.width, '600 27px ' + ui);
    }
  });
}

export const renderShareCard = (canvas: HTMLCanvasElement) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
