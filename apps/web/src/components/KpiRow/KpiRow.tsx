import type { SimulationResult } from '@cleanair/contracts';
import { formatMinutes, formatPm25, formatQualityLabel, formatUg } from '../../lib/format';
import { StumpsIcon } from '../Icons/Icons';
import './KpiRow.css';

interface KpiRowProps {
  simulation: SimulationResult;
}

export function KpiRow({ simulation }: KpiRowProps) {
  const modeLabel = simulation.mode === 'quick' ? 'Quick estimate' : 'Hour-by-hour';
  const isEmpty = simulation.totalMinutes === 0;

  return (
    <section aria-labelledby="kpi-heading" data-slot="kpi-row">
      <div className="caw-kpi-header">
        <h2 id="kpi-heading" className="co-sr-only">
          Session summary
        </h2>
        <span className="caw-mode-chip" data-slot="mode-chip">
          {modeLabel}
        </span>
      </div>

      {isEmpty ? (
        <div className="co-panel caw-empty-kpi" data-testid="empty-minutes-state" data-slot="empty-state">
          <StumpsIcon size={24} />
          <div>
            <strong>Add some training minutes to calculate estimated exposure.</strong>
            <p>Don&apos;t skip practice. Move it.</p>
          </div>
        </div>
      ) : (
        <div className="caw-scoreboard">
          <div className="caw-hero-kpi co-panel" data-slot="kpi-tile">
            <span className="caw-kpi-label" data-slot="kpi-label">
              Estimated inhaled mass ({modeLabel})
            </span>
            <strong className="caw-hero-num co-mono" data-testid="kpi-total-ug" data-slot="kpi-value">
              {formatUg(simulation.totalUg)} <span className="caw-hero-unit">µg</span>
            </strong>
          </div>

          <div className="caw-mini-kpis">
            <div className="caw-mini-tile" data-slot="kpi-tile">
              <span className="caw-kpi-label" data-slot="kpi-label">
                Estimated PM2.5
              </span>
              <strong className="co-mono" data-testid="kpi-pm25" data-slot="kpi-value">
                {formatPm25(simulation.avgPm25)} µg/m³
              </strong>
            </div>
            <div className="caw-mini-tile" data-slot="kpi-tile">
              <span className="caw-kpi-label" data-slot="kpi-label">
                Duration
              </span>
              <strong className="co-mono" data-testid="kpi-duration" data-slot="kpi-value">
                {formatMinutes(simulation.totalMinutes)}
              </strong>
            </div>
            <div className="caw-mini-tile" data-slot="kpi-tile">
              <span className="caw-kpi-label" data-slot="kpi-label">
                Evidence
              </span>
              <strong data-testid="kpi-quality" data-slot="kpi-value">
                {simulation.evidence.sourceKind==='cams'?'Regional forecast':formatQualityLabel(simulation.evidence.quality)}
              </strong>
            </div>
          </div>
        </div>
      )}

      <p className="caw-honesty-note" data-slot="honesty-copy">
        {simulation.plan.date} IST · {simulation.evidence.source}. Breathing rates are illustrative. Actual exposure may differ.
      </p>
    </section>
  );
}
