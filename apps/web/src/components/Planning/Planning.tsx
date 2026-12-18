import { useEffect, useMemo, useState } from 'react';
import { ACTIVITIES, type ActivityId, type Brief, type SimulationResult } from '@cleanair/contracts';
import { fires, grounds, istDate, istStamp, nextDate, rise, seriesFor, type Day } from '@cleanair/forecast';
import { replay, replayDates } from '@cleanair/forecast/src/model';
import { useAppStore } from '../../state/store';
import { api } from '../../lib/api';
import { buildBrief, formatClock, roundHalfUp, simulate } from '../../lib/engineAdapter';
import { formatUg, windDirectionLabel } from '../../lib/format';
import { moveItem } from '../../lib/reorder';
import './Planning.css';

export function DataPicker() {
  const { state, dispatch } = useAppStore();
  const { days, plan } = state;
  const day = days[plan.date]!;
  const recorded = day.kind === 'recorded';
  const event = recorded && rise(day.sites[plan.groundId]!.pm25);
  const today = istDate();
  const forecasts = Object.values(days)
    .filter((d) => d.kind === 'forecast')
    .sort((a, b) => a.date.localeCompare(b.date));
  const change = (date: string) => dispatch({ type: 'APPLY_PLAN', plan: { ...plan, date } });
  return (
    <section className="co-panel caw-data" aria-label="Data selection">
      <div>
        <span className="co-eyebrow">Bengaluru · IST</span>
        <h2>
          {recorded ? 'Recorded PM2.5' : 'CAMS forecast'} · {day.date}
        </h2>
        <p>
          {recorded
            ? state.series.evidence.stationName +
              ' · ' +
              state.series.evidence.stationDistanceKm +
              ' km from the ground'
            : 'Regional model · nearby grounds can share the same forecast'}
        </p>
        <small>
          Retrieved {istStamp(day.fetchedAt).slice(0, 16).replace('T', ' ')} IST
          {!recorded &&
            (day.date < today || Date.now() - Date.parse(day.fetchedAt) > 86400000) &&
            ' · Archived forecast'}
        </small>
      </div>
      <div className="caw-data-buttons">
        <label>
          Practice date and data source
          <select value={day.date} onChange={(e) => change(e.target.value)}>
            <optgroup label="CAMS forecasts">
              {forecasts.map((d) => (
                <option key={d.date} value={d.date}>
                  {d.date} · Forecast
                </option>
              ))}
            </optgroup>
            <optgroup label="Recorded monitor data">
              {Object.values(days)
                .filter((d) => d.kind === 'recorded')
                .sort((a, b) => b.date.localeCompare(a.date))
                .map((d) => (
                  <option key={d.date} value={d.date}>
                    {d.date} · Recorded{replayDates.includes(d.date) ? ' + model' : ''}
                  </option>
                ))}
            </optgroup>
          </select>
        </label>
        {days[nextDate(today)]?.kind === 'forecast' && (
          <button className="co-btn-secondary" onClick={() => change(nextDate(today))}>
            Tomorrow
          </button>
        )}
      </div>
      {event && (
        <p className="caw-rise">
          Monitor readings rose from {event.from} to {event.to} µg/m³ between {formatClock(event.start * 60)}{' '}
          and {formatClock(event.end * 60)}. Cause unverified.{' '}
          <button
            className="co-btn-secondary"
            onClick={() => dispatch({ type: 'SET_START', startMinute: event.start * 60 })}
          >
            Try {formatClock(event.start * 60)}
          </button>
        </p>
      )}
    </section>
  );
}

export function CaptainBrief({ simulation, offline }: { simulation: SimulationResult; offline: boolean }) {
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
    </section>
  );
}

type Props = { day: Day; simulation: SimulationResult };
const label = (id: ActivityId) => ACTIVITIES.find((a) => a.id === id)!.label;
export function Matchup({ day, simulation: a }: Props) {
  const [groundId, setGround] = useState(a.plan.groundId);
  const [start, setStart] = useState(360);
  const [order, setOrder] = useState([...a.plan.order]);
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
            {Array.from({ length: 1 + (1440 - a.totalMinutes) / 5 }, (_, i) => (
              <option key={i} value={i * 5}>
                {formatClock(i * 5)}
              </option>
            ))}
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
}

export function ModelCheck({ day, simulation }: Props) {
  const { plan } = simulation;
  const band = useMemo(() => replay(day, plan.groundId), [day, plan.groundId]);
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
}

export function Weather({ weather: w, hour }: { weather: number[]; hour: number }) {
  const {
    state: { plan },
  } = useAppStore();
  const events = fires.events
    .filter((e) => e.id === plan.groundId)
    .sort((a, b) => b.ist.localeCompare(a.ist));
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
          NASA FIRMS · NOAA-20 VIIRS within 25 km of {grounds.find((g) => g.id === plan.groundId)!.name}.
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
}
