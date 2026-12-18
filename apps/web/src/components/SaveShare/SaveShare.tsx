import { useState } from 'react';
import type { CompareResult, EstimationMode, Ground, Plan, SimulationResult } from '@cleanair/contracts';
import { api } from '../../lib/api';
import { formatClock } from '../../lib/engineAdapter';
import { formatUg } from '../../lib/format';
import { renderShareCard } from '../../lib/shareCard';
import './SaveShare.css';

interface SaveShareProps {
  fetchedAt: string;
  ground: Ground;
  plan: Plan;
  mode: EstimationMode;
  simulation: SimulationResult;
  compare: CompareResult;
  offline: boolean;
  onOffline: () => void;
}

export function SaveShare({
  fetchedAt,
  ground,
  plan,
  mode,
  simulation,
  compare,
  offline,
  onOffline,
}: SaveShareProps) {
  const [saving, setSaving] = useState(false);
  const [savedUrl, setSavedUrl] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [tilt, setTilt] = useState('');

  const worst = compare.windows.reduce((max, w) => (w.totalUg > max ? w.totalUg : max), simulation.totalUg);
  const savedVsWorst = Math.max(0, Math.round((worst - simulation.totalUg) * 10 + 1e-9) / 10);

  const handleSave = async () => {
    setSaving(true);
    setStatusMessage(null);
    const res = await api.savePlan({ plan, mode }, fetchedAt);
    setSaving(false);
    if (res.ok) {
      const url = `${window.location.origin}/p/${res.data.id}`;
      setSavedUrl(url);
      setStatusMessage('Link ready.');
    } else {
      if (res.error.status === 400) {
        setStatusMessage(res.error.message);
        return;
      }
      onOffline();
      setStatusMessage('Offline — saving a link needs the server connection.');
    }
  };

  const handleCopy = async () => {
    if (!savedUrl) return;
    try {
      await navigator.clipboard.writeText(savedUrl);
      setStatusMessage('Link copied.');
    } catch {
      setStatusMessage('Copy the link from the box below.');
    }
  };

  const handleShareCard = async () => {
    const blob = await renderShareCard(ground, plan, simulation, compare);
    if (!blob) {
      setStatusMessage('Could not create share card in this browser.');
      return;
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `clear-over-${plan.groundId}.png`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setStatusMessage('Share card downloaded.');
  };

  return (
    <section className="co-panel" aria-labelledby="save-share-heading" data-slot="save-share">
      <span className="co-eyebrow">Scorecard</span>
      <h2 id="save-share-heading">Save and share your plan</h2>

      <div
        className="caw-ticket-preview"
        style={{ transform: tilt || undefined }}
        onPointerMove={(e) => {
          if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
          const r = e.currentTarget.getBoundingClientRect();
          const rx = ((e.clientY - r.top) / r.height - 0.5) * -8;
          const ry = ((e.clientX - r.left) / r.width - 0.5) * 8;
          setTilt(`perspective(900px) rotateX(${rx.toFixed(1)}deg) rotateY(${ry.toFixed(1)}deg)`);
        }}
        onPointerLeave={() => setTilt('')}
      >
        <div className="caw-ticket-top">
          <span className="caw-ticket-brand">
            CLEAR <span>OVER</span>
          </span>
          <span className="co-demo-tape">
            {simulation.evidence.sourceKind === 'cams' ? 'CAMS forecast' : 'Recorded'}
          </span>
        </div>
        <p className="caw-ticket-meta">
          {plan.date} IST · {ground.name} · {formatClock(plan.startMinute)} · {simulation.totalMinutes} min
        </p>
        <p className="caw-ticket-hero co-mono">
          {savedVsWorst > 0 ? (
            <>
              {formatUg(savedVsWorst)} µg <span>less than the worst window</span>
            </>
          ) : (
            <>
              {formatUg(simulation.totalUg)} µg <span>estimated inhaled mass</span>
            </>
          )}
        </p>
        <p className="caw-ticket-tag">Same training. Cleaner hour.</p>
      </div>

      <div className="caw-share-actions">
        <button
          type="button"
          className="co-btn-primary"
          onClick={handleSave}
          disabled={saving || offline}
          data-slot="save-plan-button"
        >
          {saving ? 'Saving…' : 'Save plan'}
        </button>
        <button
          type="button"
          className="co-btn-secondary"
          onClick={handleShareCard}
          data-slot="share-card-button"
        >
          Download share card
        </button>
      </div>
      {offline && (
        <p className="caw-share-offline" data-slot="save-offline-note">
          Offline — share link saving requires the API server. You can still download the share card.
        </p>
      )}
      {savedUrl && (
        <div className="caw-saved-link-row">
          <input type="text" readOnly value={savedUrl} aria-label="Saved plan link" />
          <button type="button" className="co-btn-secondary" onClick={handleCopy}>
            Copy link
          </button>
        </div>
      )}
      {statusMessage && (
        <p className="caw-share-status" role="status" data-slot="share-status">
          {statusMessage}
        </p>
      )}
    </section>
  );
}
