import { memo } from 'react';
import type { SimulationResult } from '@cleanair/contracts';
import { formatUg } from '../../lib/format';
import './UncertaintyBand.css';

interface UncertaintyBandProps {
  hourlySimulation: SimulationResult;
}

export const UncertaintyBand = memo(function UncertaintyBand({ hourlySimulation }: UncertaintyBandProps) {
  if (hourlySimulation.totalMinutes === 0) return null;
  const opt = hourlySimulation.scenarios.find((s) => s.id === 'optimistic');
  const pess = hourlySimulation.scenarios.find((s) => s.id === 'pessimistic');
  if (!opt || !pess) return null;

  return (
    <section className="co-panel" aria-labelledby="uncertainty-heading" data-slot="uncertainty-band">
      <span className="co-eyebrow">Sensitivity check</span>
      <h2 id="uncertainty-heading">Illustrative scenarios · hour by hour</h2>
      <p className="caw-unc-value" data-testid="uncertainty-range">
        Estimated range:{' '}
        <strong className="co-mono">
          &asymp; {formatUg(opt.totalUg)}&ndash;{formatUg(pess.totalUg)} µg
        </strong>{' '}
        <span className="caw-unc-mult">(0.8&times; to 1.3&times; concentration)</span>
      </p>
      <p className="caw-unc-note">
        These multipliers show sensitivity to concentration. They give no probability of actual exposure.
      </p>
    </section>
  );
});
