import type { CompareResult, Ground, Plan, SimulationResult } from '@cleanair/contracts';
import { formatClock } from './engineAdapter';
import { formatUg } from './format';

export async function renderShareCard(
  ground: Ground,
  plan: Plan,
  sim: SimulationResult,
  compare: CompareResult,
): Promise<Blob | null> {
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 630;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Dark floodlit night background
  const grad = ctx.createLinearGradient(0, 0, 1200, 630);
  grad.addColorStop(0, '#0B141D');
  grad.addColorStop(1, '#060A0E');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Outer perforated ticket border
  ctx.strokeStyle = 'rgba(200, 255, 61, 0.55)';
  ctx.lineWidth = 3;
  ctx.setLineDash([12, 8]);
  ctx.strokeRect(28, 28, canvas.width - 56, canvas.height - 56);
  ctx.setLineDash([]);

  // Wordmark
  ctx.fillStyle = '#F4F7F2';
  ctx.font = '800 54px "Barlow Condensed", system-ui, sans-serif';
  ctx.fillText('CLEAR OVER', 68, 102);

  // Data provenance
  ctx.fillStyle = '#7C9CFF';
  ctx.fillRect(948, 60, 184, 42);
  ctx.fillStyle = '#060A0E';
  ctx.font = '700 20px "JetBrains Mono", monospace';
  ctx.fillText(sim.evidence.sourceKind==='cams'?'CAMS FORECAST':'RECORDED', 961, 88, 160);

  // Meta
  ctx.fillStyle = '#9FB0BC';
  ctx.font = '600 26px "Space Grotesk", system-ui, sans-serif';
  ctx.fillText(`${plan.date} IST · ${ground.name}  ·  ${formatClock(plan.startMinute)}  ·  ${sim.totalMinutes} min`, 68, 162);

  const worst = compare.windows.reduce((max, w) => (w.totalUg > max ? w.totalUg : max), sim.totalUg);
  const diff = Math.max(0, Math.round((worst - sim.totalUg) * 10 + 1e-9) / 10);

  // Hero figure
  ctx.fillStyle = '#39F5B5';
  ctx.font = '800 92px "Barlow Condensed", system-ui, sans-serif';
  ctx.fillText(diff>0 ? `${formatUg(diff)} µg LESS` : `${formatUg(sim.totalUg)} µg`, 68, 292);

  ctx.fillStyle = '#F4F7F2';
  ctx.font = '600 32px "Space Grotesk", system-ui, sans-serif';
  ctx.fillText(diff>0 ? 'than the worst practice window' : 'estimated inhaled PM2.5', 68, 340);

  ctx.fillStyle = '#C8FF3D';
  ctx.font = '700 26px "JetBrains Mono", monospace';
  ctx.fillText('Same training. Cleaner hour.', 68, 405);

  ctx.fillStyle = '#9FB0BC';
  ctx.font = '24px "Space Grotesk", system-ui, sans-serif';
  ctx.fillText(
    `Estimated inhaled PM2.5: ${formatUg(sim.totalUg)} µg (${sim.mode === 'quick' ? 'Quick estimate' : 'Hour-by-hour'})`,
    68,
    458,
  );

  // Mandatory honesty copy
  ctx.fillStyle = '#9FB0BC';
  ctx.font = '18px "Space Grotesk", system-ui, sans-serif';
  ctx.fillText(sim.evidence.source, 68, 535, 1050);
  ctx.fillText('Illustrative breathing rates. Actual exposure at the ground may differ.', 68, 565);

  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}
