import type { CompareResult, Ground } from '@cleanair/contracts';
import { formatUg } from '../../lib/format';
import './MarqueeTicker.css';

interface MarqueeTickerProps {
  ground: Ground;
  compare: CompareResult;
  source: string;
}

export function MarqueeTicker({ ground, compare, source }: MarqueeTickerProps) {
  const modeText = compare.mode === 'quick' ? 'QUICK' : 'HOUR-BY-HOUR';
  const items = [
    source.toUpperCase(),
    ground.name.toUpperCase(),
    `MODE: ${modeText}`,
    ...compare.windows.map(
      (w) => `${w.label}: ${formatUg(w.totalUg)} µg${w.isLowest ? ' ★ LOWEST' : ''}`,
    ),
    'SAME TRAINING. CLEANER HOUR.',
  ];

  const track = items.join('   •   ');

  return (
    <div className="co-marquee" aria-label="Practice window summary ticker" data-slot="marquee-ticker">
      <div className="co-marquee-track co-mono">
        <span>{track}</span>
        <span aria-hidden="true">{track}</span>
      </div>
    </div>
  );
}
