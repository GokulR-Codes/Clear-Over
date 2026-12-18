import { ACTIVITIES, type Plan, type SimulationResult } from '@cleanair/contracts';
import { formatMinutes, formatUg } from '../../lib/format';
import { ActivityIcon } from '../Icons/Icons';
import './ExposureByActivity.css';

interface ExposureByActivityProps {
  plan: Plan;
  simulation: SimulationResult;
}

export function ExposureByActivity({ plan, simulation }: ExposureByActivityProps) {
  const maxUg = Math.max(1, ...simulation.activities.map((a) => a.inhaledUg));
  const zeroActivities = ACTIVITIES.filter((a) => plan.minutes[a.id] === 0);

  return (
    <section className="co-panel" aria-labelledby="exposure-by-activity-heading" data-slot="exposure-by-activity">
      <span className="co-eyebrow">Training</span>
      <h2 id="exposure-by-activity-heading">Exposure by activity</h2>
      {simulation.activities.length === 0 ? (
        <p className="caw-zero-note">No active drills selected. Add some training minutes.</p>
      ) : (
        <ul className="caw-activity-list">
          {simulation.activities.map((act) => {
            const pct = Math.max(4, Math.min(100, (act.inhaledUg / maxUg) * 100));
            const share = simulation.totalUg > 0 ? act.inhaledUg / simulation.totalUg : 0;
            const tone = share > 0.34 ? 'smog' : share > 0.24 ? 'haze' : share > 0.12 ? 'beam' : 'clear';
            return (
              <li key={act.id} className="caw-activity-row" data-slot="activity-row">
                <div className="caw-activity-meta">
                  <span className="caw-act-name">
                    <span className={`caw-act-icon tone-${tone}`}>
                      <ActivityIcon id={act.id} size={16} />
                    </span>
                    {act.label}
                  </span>
                  <span className="co-mono caw-act-mins">{formatMinutes(act.minutes)}</span>
                  <strong className={`co-mono tone-${tone}`} data-testid={`activity-ug-${act.id}`}>
                    {formatUg(act.inhaledUg)} µg
                  </strong>
                </div>
                <div className="caw-seg-track" role="meter" aria-label={`${act.label} inhaled mass`} aria-valuemin={0} aria-valuemax={maxUg} aria-valuenow={act.inhaledUg}>
                  <div className={`caw-seg-fill fill-${tone}`} style={{ width: `${pct}%` }} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {zeroActivities.length > 0 && (
        <p className="caw-zero-note" data-slot="zero-activities-note">
          Off: {zeroActivities.map((a) => a.label).join(', ')}
        </p>
      )}
    </section>
  );
}
