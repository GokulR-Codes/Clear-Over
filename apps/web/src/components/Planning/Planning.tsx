import { memo, useEffect, useMemo, useState } from 'react';
import { ACTIVITIES } from '@cleanair/contracts/constants';
import type { ActivityId, Brief, Evidence, Ground, SimulationResult } from '@cleanair/contracts';
import { fires, grounds, istDate, istStamp, seriesFor, type Day } from '@cleanair/forecast';
import { formatUg, windDirectionLabel } from '../../lib/format';
import { api } from '../../lib/api';
import { buildBrief, formatClock, roundHalfUp, simulate } from '../../lib/engineAdapter';
import { moveItem } from '../../lib/reorder';
import { GroundSelector } from '../GroundSelector/GroundSelector';
import './Planning.css';

interface DataPickerProps {
  groundsList: Ground[];
  days: Record<string, Day>;
  day: Day;
  groundId: string;
  date: string;
  evidence: Evidence;
  onSelectGround: (groundId: string) => void;
  onSelectDate: (date: string) => void;
}

export const DataPicker = memo(function DataPicker({
  groundsList,
  days,
  day,
  groundId,
  date,
  evidence,
  onSelectGround,
  onSelectDate,
}: DataPickerProps) {
  const options = useMemo(
    () => Object.values({ ...days, [day.date]: day }).sort((a, b) => b.date.localeCompare(a.date)),
    [days, day],
  );
  const stale =
    day.kind === 'forecast' && (day.date < istDate() || Date.now() - Date.parse(day.fetchedAt) > 86400000);
  return (
    <>
      <div className="caw-data-buttons setup-fields">
        <GroundSelector
          grounds={groundsList}
          selectedId={groundId}
          onSelect={onSelectGround}
        />
        <label>
          Practice date and data source
          <select
            value={date}
            onChange={(e) => onSelectDate(e.target.value)}
          >
            {(['recorded', 'forecast'] as const).map((kind) => (
              <optgroup key={kind} label={kind === 'recorded' ? 'Recorded monitor data' : 'CAMS forecasts'}>
                {options
                  .filter((d) => d.kind === kind)
                  .map((d) => (
                    <option key={d.date} value={d.date}>
                      {d.date} · {kind === 'forecast' ? 'CAMS' : 'Recorded'}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
        </label>
        <div className="data-credit">
          <strong>
            {day.kind === 'recorded'
              ? evidence.stationName + ' · ' + evidence.stationDistanceKm + ' km'
              : 'CAMS Global · regional grid'}
          </strong>
          <span>Retrieved {istStamp(day.fetchedAt).slice(0, 16).replace('T', ' ')} IST</span>
        </div>
      </div>
      {stale && (
        <p role="status" className="stale">
          Archived forecast. Current conditions may have changed since this snapshot.
        </p>
      )}
    </>
  );
});

export const CaptainBrief = memo(function CaptainBrief({
  simulation,
  offline,
  children,
}: {
  simulation: SimulationResult;
  offline: boolean;
  children?: React.ReactNode;
}) {
  const local = useMemo(() => buildBrief(simulation), [simulation]);
  const [reply, setReply] = useState<{ source: Brief; brief: Brief }>();
  useEffect(() => {
    if (offline) return;
    const c = new AbortController();
    const timer = window.setTimeout(async () => {
      const res = await api.getBrief({ plan: simulation.plan, mode: simulation.mode }, c.signal);
      if (
        !c.signal.aborted &&
        res.ok &&
        res.data?.generatedBy !== 'template' &&
        typeof res.data?.headline === 'string' &&
        Array.isArray(res.data.bullets) &&
        res.data.headline.includes(simulation.totalUg.toFixed(1) + ' µg') &&
        res.data.caveat === local.caveat
      )
        setReply({ source: local, brief: res.data });
    }, 150);
    return () => {
      c.abort();
      window.clearTimeout(timer);
    };
  }, [simulation, offline, local]);
  const brief = !offline && reply?.source === local ? reply.brief : local;
  return (
    <section className="co-panel caw-brief" aria-label="Captain’s brief">
      <span className="co-eyebrow">
        Captain’s brief · {brief.generatedBy === 'template' ? 'Template' : 'AI rewrite'}
      </span>
      <h2>{brief.headline}</h2>
      <ul>
        {brief.bullets.map((b) => (
          <li key={b}>{b}</li>
        ))}
      </ul>
      <small>{brief.caveat}</small>
      {children}
    </section>
  );
});

type Props = { day: Day; simulation: SimulationResult };
const label = (id: ActivityId) => ACTIVITIES.find((a) => a.id === id)!.label;
export const Matchup = memo(function Matchup({ day, simulation: a }: Props) {
  const [groundId, setGround] = useState(a.plan.groundId);
  const [start, setStart] = useState(360);
  const [order, setOrder] = useState([...a.plan.order]);
  const startOptions = useMemo(
    () =>
      Array.from({ length: 1 + (1440 - a.totalMinutes) / 5 }, (_, i) => (
        <option key={i} value={i * 5}>
          {formatClock(i * 5)}
        </option>
      )),
    [a.totalMinutes],
  );
  const startMinute = Math.min(start, 1440 - a.totalMinutes);
  const b = simulate({ ...a.plan, order, startMinute, groundId }, seriesFor(groundId, day), 'hourly');
  const delta = roundHalfUp(Math.abs(b.totalUg - a.totalUg), 1);
  return (
    <section className="co-panel caw-match">
      <span className="co-eyebrow">
        Same {a.totalMinutes} minutes · {day.date}
      </span>
      <h2>Compare two plans</h2>
      <div className="caw-plans">
        {[a, b].map((r, i) => (
          <div key={i}>
            <h3>Plan {i ? 'B' : 'A'} · Hour by hour</h3>
            <strong className="co-mono">{formatUg(r.totalUg)} µg</strong>
            <p>
              {formatUg(r.avgPm25)} µg/m³ · {formatClock(r.startMinute)}
            </p>
            <p>{grounds.find((g) => g.id === r.plan.groundId)!.name}</p>
            <small>{r.plan.order.map(label).join(' → ')}</small>
          </div>
        ))}
      </div>
      <p data-testid="plan-difference">
        {delta === 0
          ? 'Both plans have the same estimated mass.'
          : 'Plan B estimates ' +
            formatUg(delta) +
            ' µg ' +
            (b.totalUg < a.totalUg ? 'less' : 'more') +
            (a.totalUg ? ' (' + formatUg(roundHalfUp((100 * delta) / a.totalUg, 1)) + '%)' : '') +
            ' than A.'}
      </p>
      <div className="caw-data-buttons">
        <label>
          Plan B ground
          <select value={groundId} onChange={(e) => setGround(e.target.value)}>
            {grounds.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Plan B start
          <select value={startMinute} onChange={(e) => setStart(+e.target.value)}>
            {startOptions}
          </select>
        </label>
      </div>
      <div className="caw-data-buttons">
        {order.map((id, i) => (
          <label key={i}>
            Drill {i + 1}
            <select
              value={id}
              onChange={(e) => setOrder(moveItem(order, order.indexOf(e.target.value as ActivityId), i))}
            >
              {ACTIVITIES.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.label}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
    </section>
  );
});

type ReplayFn = typeof import('@cleanair/forecast/src/model').replay;
let cachedReplay: ReplayFn | null = null;

export const ModelCheck = memo(function ModelCheck({ day, simulation }: Props) {
  const { plan } = simulation;
  const [replayFn, setReplayFn] = useState<ReplayFn | null>(() => cachedReplay);
  useEffect(() => {
    if (replayFn || day.kind !== 'recorded') return;
    let cancelled = false;
    void import('@cleanair/forecast/src/model').then((mod) => {
      cachedReplay = mod.replay;
      if (!cancelled) setReplayFn(() => mod.replay);
    });
    return () => {
      cancelled = true;
    };
  }, [day.kind, replayFn]);
  const band = useMemo(
    () => (replayFn ? replayFn(day, plan.groundId) : null),
    [replayFn, day, plan.groundId],
  );
  if (!band || !simulation.totalMinutes) return null;
  const series = seriesFor(plan.groundId, day);
  const totals = [band.p10, band.p50, band.p90].map((points) =>
    formatUg(simulate(plan, { ...series, points }, 'hourly').totalUg),
  );
  return (
    <section className="co-panel caw-brief">
      <span className="co-eyebrow">LightGBM · historical test · hour by hour</span>
      <h2>How close was the model?</h2>
      <div className="caw-plans">
        <div>
          Recorded curve<strong>{formatUg(simulation.totalUg)} µg</strong>
        </div>
        <div>
          Model median curve<strong data-testid="model-total">{totals[1]} µg</strong>
        </div>
      </div>
      <p>
        Running the adjusted lower and upper PM2.5 curves through your plan gives {totals[0]}–{totals[2]} µg.
      </p>
      <small>
        The model uses data through the first hour of {day.date} to estimate the next 24 hours. It missed some
        large peaks in testing. This range has no guaranteed coverage for a session.
      </small>
    </section>
  );
});

export const Weather = memo(function Weather({
  groundId,
  weather: w,
  hour,
}: {
  groundId: string;
  weather: number[];
  hour: number;
}) {
  const events = useMemo(
    () =>
      fires.events
        .filter((e) => e.id === groundId)
        .sort((a, b) => b.ist.localeCompare(a.ist)),
    [groundId],
  );
  const groundName = useMemo(() => grounds.find((g) => g.id === groundId)!.name, [groundId]);
  return (
    <section className="co-panel caw-brief">
      <span className="co-eyebrow">Open-Meteo · modelled weather</span>
      <h2>Conditions at {formatClock(hour * 60)} IST</h2>
      <p>
        {w[0]} °C · {w[1]}% humidity · {w[2]} hPa · {w[3]} mm rain
      </p>
      <p>
        Wind from {windDirectionLabel(w[5]!)} at {w[4]} km/h · Boundary layer {w[6]} m
      </p>
      <details>
        <summary>
          Regional heat detections · {fires.from} to {fires.to}
        </summary>
        <p>
          NASA FIRMS · NOAA-20 VIIRS within 25 km of {groundName}.
          These satellite detections cannot identify the cause of a PM2.5 rise.
        </p>
        {events.map((e, i) => (
          <p key={i}>
            {e.ist.replace('T', ' ')} IST · {e.km} km · {e.confidence} confidence
          </p>
        ))}
        {!events.length && <p>No matching detections in this file.</p>}
      </details>
    </section>
  );
});
