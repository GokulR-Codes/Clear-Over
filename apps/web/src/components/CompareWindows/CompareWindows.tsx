import { memo } from 'react';
import { START_PRESETS } from '@cleanair/contracts/constants';
import type { CompareResult } from '@cleanair/contracts';
import { formatUg, istClock } from '../../lib/format';
import './CompareWindows.css';

export function delta(value: number, reference: number) {
  if (!(reference > 0) || !Number.isFinite(reference) || !Number.isFinite(value)) return '—';
  const change = ((value - reference) * 100) / reference;
  if (Math.abs(change) < 0.05 && change) return change < 0 ? 'Down <0.1%' : 'Up <0.1%';
  return (change > 0 ? '+' : '') + change.toFixed(1) + '%';
}
export const CompareWindows = memo(function CompareWindows({
  compare,
  selectedStartMinute,
  mass,
  onSelectStart,
  empty,
}: {
  compare: CompareResult;
  selectedStartMinute: number;
  mass: number;
  empty: boolean;
  onSelectStart: (minute: number) => void;
}) {
  const valid = compare.windows.filter((w) => Number.isFinite(w.totalUg));
  const min = Math.min(...valid.map((w) => w.totalUg));
  const lowest = valid.filter((w) => w.totalUg === min);
  return (
    <section className="scoreboard" aria-label="Compare practice times">
      <div className="spread">
        <h2>Compare start times</h2>
        <span>
          {compare.mode === 'quick' ? 'Quick' : 'Hour by hour'} · Change from {istClock(selectedStartMinute)}{' '}
          IST
        </span>
      </div>
      <div className="scores">
        {START_PRESETS.map(({ minute }, i) => {
          const row = valid.find((w) => w.startMinute === minute);
          const selected = minute === selectedStartMinute;
          const low = !empty && row?.totalUg === min;
          return (
            <button
              key={minute}
              disabled={!row}
              aria-pressed={selected}
              onClick={() => onSelectStart(minute)}
            >
              <span>
                {istClock(minute)} · {['Dawn', 'Morning', 'Afternoon', 'Floodlights'][i]}
              </span>
              <strong>
                {row ? (
                  <>
                    {formatUg(row.totalUg)} <small>µg</small>
                  </>
                ) : (
                  'Unavailable'
                )}
              </strong>
              <span>{row && !empty ? delta(row.totalUg, mass) : '—'}</span>
              <b>
                {low && '★ '}
                {selected && 'Selected'}
                {selected && low && ' · '}
                {low && 'Lowest'}
              </b>
            </button>
          );
        })}
      </div>
      <span className="co-sr-only" role="status">
        {istClock(selectedStartMinute)} selected, {formatUg(mass)} micrograms.
        {!empty &&
          lowest.length > 0 &&
          ' Lowest among these times at ' + lowest.map((w) => istClock(w.startMinute)).join(', ')}
      </span>
    </section>
  );
});
