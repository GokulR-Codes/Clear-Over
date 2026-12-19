import { memo, useEffect, useRef, useState, useId, type CSSProperties } from 'react';
import type { SimulationResult, TimelinePoint, ConcentrationSeries } from '@cleanair/contracts';
import { valueAt } from '../../lib/engineAdapter';
import { formatUg, istClock } from '../../lib/format';
import { useReducedMotion } from '../../lib/motion';
import './RecordedRiseReplay.css';

// Interpolate only between adjacent samples in the engine's five-minute timeline.
export function at(points: TimelinePoint[], minute: number) {
  const first = points[0],
    last = points.at(-1);
  if (!first || !last || !Number.isFinite(minute)) return null;
  if (minute <= first.minute || first === last) return first.cumulativeUg;
  if (minute >= last.minute) return last.cumulativeUg;
  const i = points.findIndex((p) => p.minute >= minute);
  const a = points[i - 1],
    b = points[i];
  if (!a || !b || b.minute <= a.minute) return null;
  return a.cumulativeUg + ((b.cumulativeUg - a.cumulativeUg) * (minute - a.minute)) / (b.minute - a.minute);
}

export function commentary(start: number, end: number, quick: number, hourly: number) {
  const direction = end > start ? 'rose' : end < start ? 'fell' : 'held steady';
  const similar = quick > 0 && Math.abs(hourly - quick) <= quick * 0.1 + 1e-9;
  return (
    'PM2.5 ' +
    direction +
    ' from ' +
    Number(start.toFixed(2)) +
    ' to ' +
    Number(end.toFixed(2)) +
    ' µg/m³.' +
    (similar ? ' The estimates differ by at most 10% of Quick.' : '')
  );
}

export const RecordedRiseReplay = memo(function RecordedRiseReplay({
  quick,
  hourly,
  series,
  autoPlay,
}: {
  quick: SimulationResult;
  hourly: SimulationResult;
  series: ConcentrationSeries;
  autoPlay: boolean;
}) {
  const { startMinute: start, totalMinutes: duration, timeline: points } = hourly;
  const reduced = useReducedMotion();
  const [playing, setPlaying] = useState(autoPlay && !reduced && duration > 0);
  const [minute, setMinute] = useState(playing ? 0 : duration);
  const pos = useRef(minute);
  const clip = useId().replaceAll(':', '');
  const slider = useRef<HTMLInputElement>(null);
  const [table, setTable] = useState(false);
  useEffect(() => {
    if (!autoPlay) {
      setPlaying(false);
      pos.current = duration;
      setMinute(duration);
    }
  }, [autoPlay, start, duration, hourly.totalUg]);
  const max = Math.max(
    1,
    Math.ceil(Math.max(hourly.totalUg, quick.totalUg, ...hourly.scenarios.map((s) => s.totalUg)) / 10) * 10,
  );
  const x = (m: number) => (100 * (m - start)) / Math.max(1, duration);
  const y = (v: number) => 100 - (v * 100) / max;
  const drill = (m: number) =>
    (hourly.activities.find((a) => m >= a.startMinute && m < a.endMinute) ?? hourly.activities.at(-1))
      ?.label ?? '—';
  function seek(next: number) {
    pos.current = Math.max(0, Math.min(duration, next));
    setMinute(pos.current);
    setPlaying(false);
  }
  function toggle() {
    if (reduced) return seek(minute === duration ? 0 : duration);
    if (minute >= duration) {
      pos.current = 0;
      setMinute(0);
    }
    setPlaying(!playing);
  }
  useEffect(() => {
    if (autoPlay) {
      slider.current?.focus({ preventScroll: true });
      slider.current?.closest('section')?.scrollIntoView?.({ block: 'center', behavior: 'instant' });
    }
  }, [autoPlay]);
  useEffect(() => {
    if (reduced) {
      seek(duration);
      return;
    }
    if (!playing || !duration) return;
    let id = 0;
    const t0 = performance.now(),
      base = pos.current;
    function step(now: number) {
      const m = Math.min(duration, base + (Math.max(0, now - t0) * duration) / 8000);
      pos.current = m;
      setMinute(m);
      if (m < duration) id = requestAnimationFrame(step);
      else setPlaying(false);
    }
    const hide = () => {
      if (document.hidden) setPlaying(false);
    };
    document.addEventListener('visibilitychange', hide);
    id = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(id);
      document.removeEventListener('visibilitychange', hide);
    };
  }, [playing, reduced, duration]);
  if (!duration || points.length < 2 || quick.timeline.length < 2)
    return <p className="co-panel">Add drill minutes to see the session timeline.</p>;
  const path = (line: TimelinePoint[]) => line.map((p) => x(p.minute) + ',' + y(p.cumulativeUg)).join(' ');
  const current = start + minute;
  const elapsed = Math.round(minute),
    m = start + elapsed;
  const diff = hourly.totalUg - quick.totalUg;
  const show = valueAt(series, m);
  const summary =
    istClock(m) +
    ' IST · ' +
    drill(m) +
    ' · ' +
    Number(show.toFixed(2)) +
    ' µg/m³ · ' +
    formatUg(at(points, m) ?? 0) +
    ' µg hourly';
  const markerPct = x(current);
  const markerFrac = markerPct / 100;
  return (
    <section
      className="co-panel replay"
      aria-label="Session replay"
      onKeyDown={(e) => {
        if (e.target instanceof HTMLElement && e.target.closest('details')) return;
        if (e.key === ' ') {
          e.preventDefault();
          toggle();
        }
        if (['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp'].includes(e.key)) {
          e.preventDefault();
          seek(elapsed + (['ArrowLeft', 'ArrowDown'].includes(e.key) ? -1 : 1));
        }
      }}
    >
      <div className="spread">
        <div>
          <span className="co-eyebrow">Cumulative PM2.5 · µg</span>
          <h2>Session replay</h2>
        </div>
        <div className="legend">
          <span>Quick {formatUg(quick.totalUg)} µg</span>
          <span>Hourly {formatUg(hourly.totalUg)} µg</span>
        </div>
      </div>
      <div
        className="worm-stage"
        data-floating={!reduced ? 'true' : 'false'}
        style={{ '--marker-frac': String(markerFrac) } as CSSProperties}
      >
        <div className="worm">
          {[0, 0.5, 1].map((f) => (
            <div className="gridline" style={{ bottom: f * 100 + '%' }} key={f}>
              <span>{f * max}</span>
            </div>
          ))}
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            role="img"
            aria-label="Cumulative micrograms by minute. Dashed Quick and solid hourly."
          >
            <defs>
              <clipPath id={clip}>
                <rect width={markerPct} height="100" />
              </clipPath>
            </defs>
            <g clipPath={'url(#' + clip + ')'} fill="none">
              <polyline
                points={path(points)}
                stroke="var(--beam)"
                strokeWidth="3"
                vectorEffect="non-scaling-stroke"
              />
              <polyline
                points={path(quick.timeline)}
                stroke="white"
                strokeWidth="2"
                strokeDasharray="8 4"
                vectorEffect="non-scaling-stroke"
              />
            </g>
          </svg>
          <span className="marker-guide" style={{ left: markerPct + '%' }} aria-hidden="true" />
          <i
            className="seam-ball"
            style={{
              left: markerPct + '%',
              top: y(at(points, current) ?? 0) + '%',
              transform: 'translate(-50%,-50%) scale(.52) rotate(' + minute * 4 + 'deg)',
            }}
          />
        </div>
        <div className="axis">
          <span>0</span>
          <span>{duration / 2} min</span>
          <span>{duration} min</span>
        </div>
        <div className="replay-readout">
          Minute {elapsed} · {summary}
        </div>
      </div>
      <div className="replay-controls">
        <button className="co-btn-secondary" onClick={toggle}>
          {reduced ? (minute === duration ? 'Start' : 'End') : playing ? 'Pause' : 'Play'}
        </button>
        <input
          type="range"
          ref={slider}
          aria-label="Replay minute"
          min={0}
          max={duration}
          step={1}
          value={elapsed}
          aria-valuetext={playing ? 'Playing' : summary}
          onChange={(e) => seek(+e.target.value)}
        />
      </div>
      <span role="status" className="co-sr-only">
        {playing
          ? 'Playing session'
          : minute === duration
            ? 'Replay complete'
            : 'Paused at minute ' + elapsed}
      </span>
      <p>
        Hour by hour gives{' '}
        <b>
          {diff > 0 ? '+' : ''}
          {formatUg(diff)} µg
        </b>{' '}
        compared with Quick. Intermediate minutes interpolate the five-minute totals.
      </p>
      <details onToggle={(e) => setTable(e.currentTarget.open)}>
        <summary>View replay data</summary>
        {table && (
          <div tabIndex={0} className="table-scroll">
            <table>
              <caption>Session estimates at each engine sample</caption>
              <thead>
                <tr>
                  {['Minute', 'IST', 'Drill', 'PM2.5 (µg/m³)', 'Quick (µg)', 'Hourly (µg)'].map((h) => (
                    <th key={h} scope="col">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {points.map((p) => (
                  <tr key={p.minute}>
                    <th scope="row">{p.minute - start}</th>
                    <td>{istClock(p.minute)}</td>
                    <td>{drill(p.minute)}</td>
                    <td>{Number(valueAt(series, p.minute).toFixed(2))}</td>
                    <td>{formatUg(at(quick.timeline, p.minute) ?? 0)}</td>
                    <td>{formatUg(p.cumulativeUg)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </details>
    </section>
  );
});
