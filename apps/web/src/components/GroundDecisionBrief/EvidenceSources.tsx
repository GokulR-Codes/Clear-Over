import type { EstimationMode } from '@cleanair/contracts';
import { istStamp, type Day } from '@cleanair/forecast';
import { formatDateHeader } from '../../lib/format';

const evidenceUrl = 'https://github.com/GokulR-Codes/Clear-Over/blob/main/docs/EVIDENCE.md';

export function EvidenceSources({ day, mode }: { day?: Day; mode: EstimationMode }) {
  const fetched = day && istStamp(day.fetchedAt);

  return (
    <details className="ground-evidence-sources">
      <summary>How we calculated it, and what we tested</summary>
      <div>
        <h5>From air readings to a practice total</h5>
        <p>
          We multiply the amount of fine dust in the air by how much air a player is estimated to breathe during each drill.
          {mode === 'hourly' ? ' The air estimate changes through the session.' : ' This saved plan uses the air estimate at the start.'}
          {' '}Adding the drills gives the session total. Breathing rates are illustrative.
        </p>
        {day?.kind === 'forecast' && fetched && (
          <p>
            CAMS Global via Open-Meteo, retrieved {formatDateHeader(fetched.slice(0, 10)).dayMonth} at {fetched.slice(11, 16)} IST.
            The grid is about 45 km wide, so pitches within a grid cell may share an estimate.{' '}
            <a href="https://open-meteo.com/en/docs/air-quality-api">Data source and grid size</a>
          </p>
        )}
        {day?.kind === 'recorded' && <p>These historical estimates use readings from nearby CPCB or KSPCB stations via OpenAQ.</p>}
        <h5>What held up on unseen monitors</h5>
        <p>
          For 1,198 cases with older or distant readings, the monitor model’s error (RMSE) fell from{' '}
          <strong>40.64 to 29.92 µg/m³</strong> compared with using the nearest reading alone.
          Its 80% ranges covered 80.7% of 2,709 test cases. The model made no call on any of the 2,050 ground pairs
          tested. The chart uses estimated practice-session dose. <a href={evidenceUrl}>Validation results and reproducible data</a>
        </p>
      </div>
    </details>
  );
}
