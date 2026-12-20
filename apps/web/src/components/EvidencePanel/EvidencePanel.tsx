import { memo } from 'react';
import type { SimulationResult } from '@cleanair/contracts';
import { formatUg, istClock } from '../../lib/format';
import './EvidencePanel.css';

interface EvidencePanelProps {
  simulation: SimulationResult;
  groundName: string;
  highlightedNote?: string | null;
}

export const EvidencePanel = memo(function EvidencePanel({ simulation, groundName, highlightedNote }: EvidencePanelProps) {
  const { evidence, startMinute, endMinute, totalUg, activities, mode } = simulation;
  const regional = evidence.sourceKind === 'cams';
  const topDrill = activities.reduce<(typeof activities)[number] | undefined>((top, drill) =>
    !top || drill.inhaledUg > top.inhaledUg ? drill : top, undefined);

  return (
    <section className="co-panel" aria-labelledby="evidence-heading" data-slot="evidence-panel">
      <h2 id="evidence-heading">What drives the result</h2>
      <p className="caw-evidence-result">
        <strong>{formatUg(totalUg)} µg</strong> estimated PM2.5 inhaled at {groundName},
        {' '}{istClock(startMinute)}–{istClock(endMinute)} IST.
      </p>
      <dl className="caw-evidence-grid">
        <div>
          <dt>Where the numbers come from</dt>
          <dd>{evidence.source}</dd>
          <dd>{regional
            ? <>CAMS Global uses a regional grid of about 45 km. Nearby grounds may share a value. <a href="https://open-meteo.com/en/docs/air-quality-api">Open-Meteo data and resolution</a></>
            : evidence.stationName && `${evidence.stationName} · ${evidence.stationDistanceKm} km from the ground`}</dd>
        </div>
        <div>
          <dt>Data fetched</dt>
          <dd className="co-mono"><time dateTime={evidence.fetchedAt}>{evidence.fetchedAt.slice(0, 10)} · {evidence.fetchedAt.slice(11, 16)} IST</time></dd>
        </div>
        <div>
          <dt>Why timing and drills matter</dt>
          <dd>{mode === 'hourly' ? 'Each drill uses the PM2.5 during its time window, its minutes and its assumed breathing rate.'
            : 'This saved plan uses the PM2.5 at the start for each drill, weighted by its minutes and assumed breathing rate.'}</dd>
          {topDrill && totalUg > 0 && <dd><b>{topDrill.label}</b> contributes {formatUg(topDrill.inhaledUg)} µg
            ({Math.round(100 * topDrill.inhaledUg / totalUg)}% of the session) over {topDrill.minutes} min
            at {topDrill.ventilationLpm} L/min.</dd>}
        </div>
        <div>
          <dt>How to read the comparison</dt>
          <dd>Every ground gets the same start time, duration and drills. Differences in the air values drive changes in dose. Wind, roads and land use give local context.</dd>
          <dd>Individual breathing rates and conditions at the pitch can differ.</dd>
        </div>
      </dl>
      {highlightedNote && (
        <p className="caw-highlight-note" data-slot="evidence-highlight">
          Map feature · <strong>{highlightedNote}</strong>
        </p>
      )}
    </section>
  );
});
