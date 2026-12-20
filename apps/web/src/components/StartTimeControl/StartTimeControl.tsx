import { memo, useLayoutEffect, useMemo, useRef } from 'react';
import { DAY_END_MINUTE, START_PRESETS, STEP_MIN, type ConcentrationPoint } from '@cleanair/contracts/constants';
import { istClock, formatUg } from '../../lib/format';
import { BallRailMarker } from '../BallRailMarker/BallRailMarker';
import { reducedMotion } from '../../lib/motion';
import './StartTimeControl.css';

interface Props {
  startMinute: number;
  totalMinutes: number;
  mass: number;
  limitMessage: string | null;
  points: ConcentrationPoint[];
  onChange: (minute: number) => void;
}
export const StartTimeControl = memo(function StartTimeControl({
  startMinute,
  totalMinutes,
  mass,
  limitMessage,
  points,
  onChange,
}: Props) {
  const max = DAY_END_MINUTE - totalMinutes;
  const presets = useRef<HTMLDivElement>(null);
  const selected = START_PRESETS.findIndex((p) => p.minute === startMinute);
  useLayoutEffect(() => {
    const wrap = presets.current!;
    const pill = wrap.querySelector('i')!;
    const align = () => {
      const active = wrap.querySelectorAll('button')[selected];
      if (!active) {
        pill.style.display = 'none';
        pill.style.width = '';
        pill.style.left = '';
        return;
      }
      pill.style.display = '';
      const cross = pill.offsetTop !== active.offsetTop;
      if (cross && !reducedMotion() && pill.style.width) {
        const ghost = pill.cloneNode() as HTMLElement;
        wrap.append(ghost);
        const fade = ghost.animate([{ opacity: 1 }, { opacity: 0 }], 180);
        fade.onfinish = () => ghost.remove();
        pill.animate([{ opacity: 0 }, { opacity: 1 }], 180);
      }
      Object.assign(pill.style, {
        top: active.offsetTop + 'px',
        left: active.offsetLeft + 'px',
        width: active.offsetWidth + 'px',
        opacity: '1',
        transition: cross ? 'none' : '',
      });
    };
    align();
    if (!window.ResizeObserver) return;
    const observer = new ResizeObserver(align);
    observer.observe(wrap);
    return () => observer.disconnect();
  }, [selected]);
  const profilePoints = useMemo(() => {
    const scale = Math.max(1, ...points.map((p) => p.pm25));
    const profile = points
      .filter((p) => p.minute <= max)
      .map((p) => (p.minute / max) * 100 + ',' + (30 - (p.pm25 / scale) * 29));
    const last = points[Math.floor(max / 60)];
    const next = points[Math.ceil(max / 60)];
    if (last && next && max % 60)
      profile.push('100,' + (30 - ((last.pm25 + ((next.pm25 - last.pm25) * (max % 60)) / 60) / scale) * 29));
    return profile.join(' ');
  }, [points, max]);
  return (
    <section className="start-time">
      <label htmlFor="start-time-range">
        Practice start <span>IST · 5 min steps</span>
      </label>
      <div className="rail">
        <svg aria-hidden="true" viewBox="0 0 100 32" preserveAspectRatio="none">
          <polyline
            points={profilePoints}
            stroke="#75a7b9"
            strokeWidth="1.5"
            fill="none"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <div className="crease">
          <div
            style={{
              position: 'absolute',
              top: 0,
              bottom: 0,
              left: (startMinute / max) * 100 + '%',
              width: 0,
              pointerEvents: 'none',
            }}
          >
            <BallRailMarker startMinute={startMinute} />
          </div>
        </div>
        <input
          id="start-time-range"
          type="range"
          min={0}
          max={max}
          step={STEP_MIN}
          value={startMinute}
          aria-valuetext={istClock(startMinute) + ' IST, ' + formatUg(mass) + ' micrograms'}
          onChange={(e) => onChange(+e.target.value)}
        />
      </div>
      <div className="rail-ends">
        <span>00:00</span>
        <span>Latest {istClock(max)}</span>
      </div>
      <div className="presets" ref={presets} role="group" aria-label="Start time presets">
        <i aria-hidden="true" />
        {START_PRESETS.map(({ minute }, i) => (
          <button
            key={minute}
            data-slot="start-preset"
            aria-pressed={selected === i}
            disabled={minute > max}
            onClick={() => onChange(minute)}
            onKeyDown={(e) => {
              if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
              e.preventDefault();
              const buttons = presets.current!.querySelectorAll<HTMLButtonElement>('button:enabled');
              buttons[
                (i + buttons.length + (['ArrowLeft', 'ArrowUp'].includes(e.key) ? -1 : 1)) % buttons.length
              ]?.focus();
            }}
          >
            {istClock(minute)}
          </button>
        ))}
      </div>
      {limitMessage && <p role="alert">{limitMessage}</p>}
    </section>
  );
});
