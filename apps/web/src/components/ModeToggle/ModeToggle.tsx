import { memo } from 'react';
import type { EstimationMode } from '@cleanair/contracts';
import { reducedMotion } from '../../lib/motion';
import { CheckIcon } from '../Icons/Icons';
import './ModeToggle.css';

interface ModeToggleProps {
  mode: EstimationMode;
  onChange: (mode: EstimationMode) => void;
}

export const ModeToggle = memo(function ModeToggle({ mode, onChange }: ModeToggleProps) {
  const isHourly = mode === 'hourly';

  return (
    <section className="caw-mode-wrap" aria-labelledby="mode-toggle-heading" data-slot="mode-toggle">
      <div className="caw-mode-head">
        <h2 id="mode-toggle-heading">Estimation mode</h2>
        <button
          type="button"
          role="switch"
          aria-checked={isHourly}
          aria-label="Toggle between Quick estimate and Hour-by-hour"
          data-testid="mode-switch"
          data-state={isHourly ? 'hourly' : 'quick'}
          className="caw-squash-switch"
          onClick={(e) => {
            if (!reducedMotion())
              e.currentTarget
                .querySelector('.caw-switch-thumb')
                ?.animate?.([{ scale: '1 1' }, { scale: '.9 1' }, { scale: '1 1' }], 140);
            onChange(isHourly ? 'quick' : 'hourly');
          }}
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
          ? 'Uses the hourly curve through the session.'
          : 'Uses the starting PM2.5 level for the whole session.'}
      </p>
    </section>
  );
});
