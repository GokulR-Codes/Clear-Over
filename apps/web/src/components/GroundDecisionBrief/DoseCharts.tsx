import type { VenueAssessment } from '@cleanair/core';
import { formatUg } from '../../lib/format';

interface GroundChartProps {
  ranked: VenueAssessment[];
  lowestGroup: VenueAssessment[];
  preferred?: VenueAssessment;
  previous?: VenueAssessment;
}

export function GroundDoseChart({ ranked, lowestGroup, preferred, previous }: GroundChartProps) {
  const maxDose = Math.max(1, ...ranked.map((venue) => venue.totalUg));

  return (
    <figure className="sgd-dose-chart">
      <figcaption>Same practice at every ground</figcaption>
      <p>Estimated fine dust inhaled in micrograms (µg). A shorter bar means less.</p>
      <ul className="sgd-ground-bars">
        {ranked.map((venue) => (
          <li key={venue.id} data-ground={venue.id} className={venue.isCurrent ? 'is-current' : undefined}>
            <div className="ground-bar-label">
              <strong>{venue.name}</strong>
              <span className="ground-bar-value">{formatUg(venue.totalUg)} µg</span>
            </div>
            {(venue.isCurrent || previous?.id === venue.id || preferred?.id === venue.id || lowestGroup.includes(venue)) && (
              <div className="ground-bar-tags">
                {venue.isCurrent && <span>{previous ? 'After switch · Selected' : 'Selected'}</span>}
                {previous?.id === venue.id && <span>Before switch</span>}
                {preferred?.id === venue.id && <span>Suggested</span>}
                {lowestGroup.includes(venue) && <span>{lowestGroup.length > 1 ? 'Lowest group' : 'Lowest estimate'}</span>}
              </div>
            )}
            <div className="ground-bar-track" aria-hidden="true">
              <span style={{ width: 100 * venue.totalUg / maxDose + '%' }} />
            </div>
          </li>
        ))}
      </ul>
    </figure>
  );
}

export function DrillDoseChart({ focus, reference }: { focus: VenueAssessment; reference?: VenueAssessment }) {
  const maxDose = Math.max(1, ...[focus, reference].flatMap((venue) => venue?.activities.map((drill) => drill.inhaledUg) ?? []));

  return (
    <figure className="ground-drill-chart">
      <figcaption>Where the dose comes from</figcaption>
      <p>{reference ? 'Each pair compares the estimated dust inhaled during the same drill.' : 'Each bar shows the estimated dust inhaled during one drill.'}</p>
      <p className="ground-drill-key">
        <span>{focus.name}</span>
        {reference && <span className="is-reference">{reference.name}</span>}
      </p>
      <ul>
        {focus.activities.map((drill) => {
          const other = reference?.activities.find(({ id }) => id === drill.id);
          return (
            <li key={drill.id}>
              <div><strong>{drill.label}</strong> <span className="ground-drill-minutes">{drill.minutes} min</span></div>
              <div className="ground-drill-bar">
                <div className="ground-bar-track" aria-hidden="true">
                  <span style={{ width: 100 * drill.inhaledUg / maxDose + '%' }} />
                </div>
                <span><span className="co-sr-only">{focus.name} </span>{formatUg(drill.inhaledUg)} µg</span>
              </div>
              {other && reference && (
                <div className="ground-drill-bar is-reference">
                  <div className="ground-bar-track" aria-hidden="true">
                    <span style={{ width: 100 * other.inhaledUg / maxDose + '%' }} />
                  </div>
                  <span><span className="co-sr-only">{reference.name} </span>{formatUg(other.inhaledUg)} µg</span>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </figure>
  );
}
