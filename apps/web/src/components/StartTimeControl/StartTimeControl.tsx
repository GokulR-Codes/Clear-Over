import { DAY_END_MINUTE, START_PRESETS, STEP_MIN, type ConcentrationPoint } from '@cleanair/contracts';
import { formatClock } from '../../lib/engineAdapter';
import { CheckIcon } from '../Icons/Icons';
import './StartTimeControl.css';

interface StartTimeControlProps {
  startMinute: number;
  totalMinutes: number;
  limitMessage: string | null;
  points: ConcentrationPoint[];
  onChange: (minute: number) => void;
}

const PRESET_CAPTIONS: Record<number, string> = {
  360: 'Dawn nets',
  600: 'Morning',
  840: 'Afternoon',
  1080: 'Floodlights',
};

export function StartTimeControl({ startMinute, totalMinutes, limitMessage, points, onChange }: StartTimeControlProps) {
  const maxStart = Math.max(0, DAY_END_MINUTE - totalMinutes);
  const maxPm = Math.max(60, ...points.map((p) => p.pm25));

  // Build simple 24h day-arc path reflecting PM2.5 glow profile
  const arcPoints = points.map((pt) => {
    const x = 12 + (pt.minute / DAY_END_MINUTE) * 276;
    const y = 42 - (pt.pm25 / maxPm) * 28;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const puckX = 12 + (startMinute / DAY_END_MINUTE) * 276;

  return (
    <section className="caw-start-section" aria-labelledby="start-time-heading" data-slot="start-time-control">
      <div className="caw-start-head">
        <h3 id="start-time-heading">Practice start time</h3>
        <strong className="co-mono caw-start-clock" data-testid="start-time-readout" data-slot="start-time-readout">
          {formatClock(startMinute)}
        </strong>
      </div>

      {/* Day-arc PM2.5 profile preview */}
      <svg viewBox="0 0 300 48" className="caw-day-arc" aria-hidden="true">
        <defs>
          <linearGradient id="coArcGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="var(--haze)" />
            <stop offset="28%" stopColor="var(--smog)" />
            <stop offset="58%" stopColor="var(--clear)" />
            <stop offset="82%" stopColor="var(--haze)" />
            <stop offset="100%" stopColor="var(--demo)" />
          </linearGradient>
        </defs>
        <polyline
          points={arcPoints.join(' ')}
          fill="none"
          stroke="url(#coArcGrad)"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.85"
        />
        <line x1={puckX} y1="6" x2={puckX} y2="44" stroke="var(--beam)" strokeWidth="1.5" strokeDasharray="3 2" />
        <circle cx={puckX} cy="24" r="5" fill="var(--beam)" stroke="var(--ink)" strokeWidth="2" />
      </svg>

      <div className="caw-start-presets" role="radiogroup" aria-label="Start time presets">
        {START_PRESETS.map((preset) => {
          const disabled = preset.minute + totalMinutes > DAY_END_MINUTE;
          const checked = startMinute === preset.minute;
          return (
            <label
              key={preset.minute}
              className="caw-start-preset"
              data-slot="start-preset"
              data-state={disabled ? 'disabled' : checked ? 'selected' : 'default'}
            >
              <input
                type="radio"
                name="start-preset"
                value={preset.minute}
                checked={checked}
                disabled={disabled}
                onChange={() => onChange(preset.minute)}
                className="co-sr-only"
              />
              <span className="caw-preset-top">
                <strong>{preset.label}</strong>
                {checked && <CheckIcon size={12} />}
              </span>
              <small>{disabled ? 'Past midnight' : (PRESET_CAPTIONS[preset.minute] ?? '')}</small>
            </label>
          );
        })}
      </div>

      <div className="caw-start-slider-row">
        <label htmlFor="start-time-range" className="caw-slider-label">
          <span>Slide start (5-min steps)</span>
          <span className="co-mono">00:00 – {formatClock(maxStart)}</span>
        </label>
        <input
          id="start-time-range"
          type="range"
          className="co-range"
          min={0}
          max={maxStart}
          step={STEP_MIN}
          value={Math.min(startMinute, maxStart)}
          onChange={(e) => onChange(Number(e.target.value))}
          data-slot="start-time-slider"
        />
      </div>

      {limitMessage && (
        <p className="caw-limit-alert" role="alert" data-slot="limit-message">
          {limitMessage}
        </p>
      )}
    </section>
  );
}
