import { useState } from 'react';
import type { Alert } from '@cleanair/contracts';
import { AlertIcon } from '../Icons/Icons';
import './Alerts.css';

interface AlertsProps {
  alerts: Alert[];
}

export function Alerts({ alerts }: AlertsProps) {
  const [dismissed, setDismissed] = useState<Set<string>>(() => new Set());
  const visible = alerts.filter((a) => !dismissed.has(a.id));
  if (visible.length === 0) return null;

  const latest = visible[0]!;
  return (
    <section aria-labelledby="alerts-heading" data-slot="alerts">
      <h2 id="alerts-heading" className="co-sr-only">
        Condition alerts
      </h2>
      <div role="status" className="caw-alert-banner" data-slot="alert-banner" data-state={latest.severity}>
        <div className="caw-alert-body">
          <span className="caw-alert-icon">
            <AlertIcon size={18} />
          </span>
          <div>
            <strong>{latest.title}</strong>
            <p>{latest.message}</p>
          </div>
        </div>
        <button
          type="button"
          className="co-btn-secondary"
          onClick={() => setDismissed((prev) => new Set([...prev, latest.id]))}
          aria-label="Dismiss alert"
        >
          Dismiss
        </button>
      </div>
      {visible.length > 1 && (
        <ul className="caw-alert-list">
          {visible.slice(1).map((a) => (
            <li key={a.id}>
              <strong>{a.title}:</strong> {a.message}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
