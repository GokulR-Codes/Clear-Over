import type { EstimationMode } from '@cleanair/contracts';
import { CheckIcon } from '../Icons/Icons';
import './ModeToggle.css';

interface ModeToggleProps {
  mode: EstimationMode;
  onChange: (mode: EstimationMode) => void;
}

export function ModeToggle({ mode, onChange }: ModeToggleProps) {
  const isHourly = mode === 'hourly';

  return (
    <section className="caw-mode-wrap" aria-labelledby="mode-toggle-heading" data-slot="mode-toggle">
      <div className="caw-mode-head">
        <h3 id="mode-toggle-heading">Estimation mode</h3>
        <button
          type="button"
          role="switch"
          aria-checked={isHourly}
          aria-label="Toggle between Quick estimate and Hour-by-hour"
          data-testid="mode-switch"
          data-state={isHourly ? 'hourly' : 'quick'}
          className="caw-squash-switch"
          onClick={() => onChange(isHourly ? 'quick' : 'hourly')}
        >
          <span className={`caw-switch-label ${!isHourly ? 'is-active' : ''}`}>
            {!isHourly && <CheckIcon size={12} />} Quick
          </span>
          <span className={`caw-switch-thumb ${isHourly ? 'is-right' : ''}`} aria-hidden="true" />
          <span className={`caw-switch-label ${isHourly ? 'is-active' : ''}`}>
            {isHourly && <CheckIcon size={12} />} Hour-by-hour
          </span>
        </button>
      </div>
      <p className="caw-mode-desc" aria-live="polite">
        {isHourly
          ? 'Hour-by-hour (more precise): integrates minute by minute, catching mid-practice spikes.'
          : 'Quick estimate: applies one PM2.5 reading from session start to the whole session.'}
      </p>
    </section>
  );
}
