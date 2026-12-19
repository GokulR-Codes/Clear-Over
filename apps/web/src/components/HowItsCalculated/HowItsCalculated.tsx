import { memo } from 'react';
import type { SimulationResult } from '@cleanair/contracts';
import { formatMinutes, formatUg } from '../../lib/format';
import './HowItsCalculated.css';

interface HowItsCalculatedProps {
  simulation: SimulationResult;
}

export const HowItsCalculated = memo(function HowItsCalculated({ simulation }: HowItsCalculatedProps) {
  return (
    <section className="co-panel" aria-labelledby="calc-heading" data-slot="how-its-calculated">
      <span className="co-eyebrow">The sums</span>
      <h2 id="calc-heading">How it&apos;s calculated</h2>
      <p className="caw-formula co-mono">
        inhaled mass (µg) = &Sigma; [PM2.5 (µg/m³) &times; ventilation (L/min) &divide; 1,000 &times; duration (min)]
      </p>
      <p className="caw-units co-mono">µg/m³ &times; (L/min &divide; 1,000) &times; minutes = µg</p>

      <div className="caw-table-wrap">
        <table data-slot="calc-table">
          <thead>
            <tr>
              <th scope="col">Activity</th>
              <th scope="col">Duration</th>
              <th scope="col">Ventilation*</th>
              <th scope="col">Inhaled mass</th>
            </tr>
          </thead>
          <tbody>
            {simulation.activities.map((act) => (
              <tr key={act.id}>
                <td>{act.label}</td>
                <td className="co-mono">{formatMinutes(act.minutes)}</td>
                <td className="co-mono">{act.ventilationLpm} L/min</td>
                <td className="co-mono">{formatUg(act.inhaledUg)} µg</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row">SESSION TOTAL</th>
              <td className="co-mono">{formatMinutes(simulation.totalMinutes)}</td>
              <td>—</td>
              <td className="co-mono" data-testid="calc-session-total">
                {formatUg(simulation.totalUg)} µg
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      <p className="caw-calc-footnote" data-slot="calc-footnote">
        *Illustrative ventilation rates. Assumes a constant PM2.5 concentration within each session in Quick mode. Actual inhaled mass varies.
      </p>
    </section>
  );
});
