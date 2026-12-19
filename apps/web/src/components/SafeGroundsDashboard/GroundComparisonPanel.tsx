import { useEffect, useState } from 'react';
import type { GroundComparison, IndiaCity } from '@cleanair/contracts/india';
import { api } from '../../lib/api';

const percent = (p: number) => Math.round(p * 100) + '%';
const clock = (at: string) => new Date(at).toLocaleString('en-IN', {
  timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
});

export function GroundComparisonPanel({ city, venue, date, start }: {
  city: IndiaCity; venue: string; date: string; start: number;
}) {
  const others = city.venues.filter(v => v.id !== venue);
  const [choice, setChoice] = useState('');
  const b = others.find(v => v.id === choice)?.id ?? others[0]?.id;
  const name = (id: string) => city.venues.find(v => v.id === id)?.name;
  const [result, setResult] = useState<{ key: string; value: GroundComparison }>();
  const key = new URLSearchParams({ city: city.id, a: venue, b: b ?? '', date, start: String(start) }).toString();
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      const response = await api.getGroundComparison(key, controller.signal);
      if (!controller.signal.aborted) setResult({ key, value: response.ok ? response.data :
        { decision: 'INDETERMINATE', reason: 'Monitor comparison unavailable.' } });
    }
    const timer = setTimeout(load, 200);
    const refresh = setInterval(load, 5 * 60000);
    return () => { controller.abort(); clearTimeout(timer); clearInterval(refresh); };
  }, [key]);
  const data = result?.key === key ? result.value : undefined;
  if (!b) return null;
  return <section className="sgd-date-panel sgd-compare" aria-label="Compare grounds with uncertainty">
    <div className="sgd-date-header">
      <strong>Compare hourly PM2.5</strong>
      <label>{name(venue)} vs{' '}
        <select aria-label="Second ground" value={b} onChange={e => setChoice(e.target.value)}>
          {others.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
        </select>
      </label>
    </div>
    {!data ? <span>Checking monitor coverage…</span> : 'reason' in data ?
      <span>Indeterminate · {data.reason}</span> : <>
      <div aria-live="polite"><b>{data.decision === 'INDETERMINATE' ? 'Indeterminate' :
        name(data.decision === 'PLAY_GROUND_A' ? venue : b) + ' is likely cleaner'}</b>
        {' · '}{percent(data.p_a_cleaner)} chance {name(venue)} is cleaner at {clock(data.at)} IST
      </div>
      {data.grounds.map(g => <div key={g.monitor.id}>
        <strong>{name(g.monitor.id)} · {g.p50} µg/m³</strong> · 80% interval {g.intervals['80'].join('–')}
        <small>{g.monitor.station} · {g.monitor.km} km away · {Math.round(g.monitor.age_min)} min old at issue
          {' · '}last reported {clock(g.monitor.station_last_reported_utc)} IST · ESS {g.ess}
          {g.calibration_warning && ' · ' + (g.calibration_warning === 'LOW_SUPPORT' ?
            'Low calibration support' : 'Beyond tested lag range')}</small>
      </div>)}
      <div>Chance of PM2.5 at or below {data.threshold} µg/m³ over the next 24 hours</div>
      <div className="sgd-hourly" tabIndex={0} role="region" aria-label="Hourly probabilities, India time">
        <table><thead><tr><th>IST</th>{data.curve.map(r =>
          <th key={r.at}>{clock(r.at)}</th>)}</tr></thead>
          <tbody>{data.grounds.map((g,k) => <tr key={g.monitor.id}><th>{name(g.monitor.id)}</th>
            {data.curve.map(r => <td key={r.at} className={r.warnings[k] ? 'weak' : ''}>
              {percent(r.probabilities[k]!)}{r.warnings[k] ? '*' : ''}</td>)}</tr>)}</tbody>
        </table>
      </div>
      <strong>{data.best ? 'Best supported hour · ' + name(data.best.id) + ' · ' + clock(data.best.at) +
        ' IST · ' + percent(data.best.probability) : 'No supported hour reaches 80% confidence.'}</strong>
      <small>* Limited support. Hourly estimates use OpenAQ monitors and the next whole hour.
        The practice threshold is a planning preference. It does not establish exercise safety.</small>
    </>}
  </section>;
}
