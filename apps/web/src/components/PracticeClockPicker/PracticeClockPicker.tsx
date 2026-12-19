import { memo } from 'react';
import { istClock } from '../../lib/format';
import './PracticeClockPicker.css';

interface PracticeClockPickerProps {
  valueMinute: number; // 0..1320 (multiple of 5 or 15)
  maxMinute?: number;
  onChange: (minute: number) => void;
}

const HOURS_12 = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const MINUTES = [0, 15, 30, 45];
const QUICK_SLOTS = [
  { label: 'Dawn 6 AM', minute: 360 },
  { label: 'Morning 9 AM', minute: 540 },
  { label: 'Afternoon 2 PM', minute: 840 },
  { label: 'Evening 6 PM', minute: 1080 },
];

export const PracticeClockPicker = memo(function PracticeClockPicker({
  valueMinute,
  maxMinute = 1320,
  onChange,
}: PracticeClockPickerProps) {
  const safeMinute = Math.max(0, Math.min(maxMinute, valueMinute));
  const hour24 = Math.floor(safeMinute / 60);
  const minutePart = Math.floor(safeMinute % 60);
  const isPm = hour24 >= 12;
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;

  const angleDeg = (hour12 % 12) * 30;
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  const handX = 130 + Math.cos(rad) * 76;
  const handY = 130 + Math.sin(rad) * 76;

  function setTime(nextHour12: number, nextIsPm: boolean, nextMin: number) {
    let h = nextHour12 % 12;
    if (nextIsPm) h += 12;
    const total = Math.max(0, Math.min(maxMinute, h * 60 + nextMin));
    onChange(total);
  }

  return (
    <div className="pclk" data-slot="practice-clock-picker">
      <div className="pclk-digital" aria-live="polite">
        <strong>
          {hour12}:{String(minutePart).padStart(2, '0')}
        </strong>
        <span className="pclk-period">
          {isPm ? 'PM' : 'AM'} · {istClock(safeMinute)} IST
        </span>
      </div>

      <div className="pclk-dial" role="group" aria-label="Select practice hour on clock face">
        <svg viewBox="0 0 260 260" className="pclk-svg" aria-hidden="true">
          <defs>
            <radialGradient id="pclk-glow" cx="50%" cy="50%" r="55%">
              <stop offset="0%" stopColor="#1b3042" />
              <stop offset="100%" stopColor="#09131c" />
            </radialGradient>
          </defs>
          <circle cx="130" cy="130" r="122" fill="url(#pclk-glow)" stroke="#2e485c" strokeWidth="2" />
          <circle cx="130" cy="130" r="112" fill="none" stroke="rgba(200,255,61,0.22)" strokeDasharray="3 6" />
          <line x1="130" y1="130" x2={handX} y2={handY} stroke="#c8ff3d" strokeWidth="4" strokeLinecap="round" />
          <circle cx="130" cy="130" r="7" fill="#c8ff3d" />
          <circle cx={handX} cy={handY} r="17" fill="#c8ff3d" opacity="0.24" />
        </svg>

        {HOURS_12.map((h, i) => {
          const deg = i * 30;
          const r = ((deg - 90) * Math.PI) / 180;
          const left = ((130 + Math.cos(r) * 86) / 260) * 100;
          const top = ((130 + Math.sin(r) * 86) / 260) * 100;
          const candidate24 = (h % 12) + (isPm ? 12 : 0);
          const candidateMin = candidate24 * 60 + minutePart;
          const active = h === hour12;
          const disabled = candidateMin > maxMinute;
          return (
            <button
              key={h}
              type="button"
              className={`pclk-hour${active ? ' is-active' : ''}`}
              style={{ left: `${left}%`, top: `${top}%` }}
              aria-label={`${h} ${isPm ? 'PM' : 'AM'}`}
              aria-pressed={active}
              disabled={disabled}
              onClick={() => setTime(h, isPm, minutePart)}
            >
              {active && <span className="pclk-ball" aria-hidden="true" />}
              <span>{h}</span>
            </button>
          );
        })}
      </div>

      <div className="pclk-subcontrols">
        <div className="pclk-ampm" role="group" aria-label="AM or PM">
          <button
            type="button"
            className={!isPm ? 'is-active' : ''}
            aria-pressed={!isPm}
            onClick={() => setTime(hour12, false, minutePart)}
          >
            AM
          </button>
          <button
            type="button"
            className={isPm ? 'is-active' : ''}
            aria-pressed={isPm}
            onClick={() => setTime(hour12, true, minutePart)}
          >
            PM
          </button>
        </div>

        <div className="pclk-mins" role="group" aria-label="Minutes">
          {MINUTES.map((m) => {
            const candidate = hour24 * 60 + m;
            return (
              <button
                key={m}
                type="button"
                className={minutePart === m ? 'is-active' : ''}
                aria-pressed={minutePart === m}
                disabled={candidate > maxMinute}
                onClick={() => setTime(hour12, isPm, m)}
              >
                :{String(m).padStart(2, '0')}
              </button>
            );
          })}
        </div>
      </div>

      <div className="pclk-quick" role="group" aria-label="Quick practice times">
        {QUICK_SLOTS.map((slot) => (
          <button
            key={slot.minute}
            type="button"
            className={safeMinute === slot.minute ? 'is-active' : ''}
            disabled={slot.minute > maxMinute}
            onClick={() => onChange(slot.minute)}
          >
            {slot.label}
          </button>
        ))}
      </div>
    </div>
  );
});
