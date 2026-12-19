import { memo } from 'react';
import type { Evidence } from '@cleanair/contracts';
import { formatQualityLabel } from '../../lib/format';
import './EvidencePanel.css';

interface EvidencePanelProps {
  evidence: Evidence;
  highlightedNote?: string | null;
}

export const EvidencePanel = memo(function EvidencePanel({ evidence, highlightedNote }: EvidencePanelProps) {
  return (
    <section className="co-panel" aria-labelledby="evidence-heading" data-slot="evidence-panel">
      <span className="co-eyebrow">Pitch report</span>
      <h2 id="evidence-heading">Evidence &amp; limitations</h2>
      <dl className="caw-evidence-grid">
        <div>
          <dt>Source</dt>
          <dd>{evidence.source}</dd>
        </div>
        <div>
          <dt>Quality</dt>
          <dd data-testid="evidence-quality">{evidence.sourceKind==='cams'?'Regional model':formatQualityLabel(evidence.quality)}</dd>
        </div>
        <div>
          <dt>Station</dt>
          <dd>
            {evidence.stationName ?? 'None'}
            {evidence.stationDistanceKm !== null ? ` (${evidence.stationDistanceKm} km)` : ''}
          </dd>
        </div>
        <div>
          <dt>Last observation</dt>
          <dd className="co-mono">{evidence.observedAt ?? 'Forecast only'}</dd>
        </div>
        <div>
          <dt>Fetched at</dt>
          <dd className="co-mono">{evidence.fetchedAt}</dd>
        </div>
        <div>
          <dt>Version</dt>
          <dd className="co-mono" data-testid="evidence-version">
            v{evidence.version}
          </dd>
        </div>
      </dl>

      {highlightedNote && (
        <p className="caw-highlight-note" data-slot="evidence-highlight">
          Selected map feature: <strong>{highlightedNote}</strong>
        </p>
      )}

      <div className="caw-evidence-cols">
        <div>
          <h3>What&apos;s missing</h3>
          <ul className="caw-missing-list">
            {evidence.missing.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
        {evidence.notes.length > 0 && (
          <div>
            <h3>Notes</h3>
            <ul>
              {evidence.notes.map((note, idx) => (
                <li key={idx}>{note}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
});
