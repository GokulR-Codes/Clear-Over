import type { EstimationMode } from '@cleanair/contracts';
import type { VenueAssessment, VenueBestTime } from '@cleanair/core';
import { doseGap, hasMeaningfulGap, VENUE_TIE_MARGIN_UG } from '../../lib/engineAdapter';
import { istStamp, type Day } from '@cleanair/forecast';
import { formatDateHeader, formatUg, istClock } from '../../lib/format';

const evidenceUrl = 'https://github.com/GokulR-Codes/Clear-Over/blob/main/docs/EVIDENCE.md';

interface Props {
  current: VenueAssessment;
  ranked: VenueAssessment[];
  preferred?: VenueAssessment;
  day?: Day;
  mode: EstimationMode;
  bestTime?: VenueBestTime | null;
}

export function GroundDecisionBrief({ current, ranked, preferred, day, mode, bestTime }: Props) {
  const best = ranked[0]!;
  const compared = preferred ?? current;
  const nearLowest = ranked.filter((venue) => !hasMeaningfulGap(venue, best));
  const nearbyTies = nearLowest.filter((venue) => venue.id !== compared.id);
  const nextHigher = ranked.find((venue) => hasMeaningfulGap(venue, compared));
  const reference = preferred ? current : nextHigher ?? nearbyTies[0];
  const difference = reference ? doseGap(reference, compared) : 0;
  const lower = reference && hasMeaningfulGap(reference, compared);
  const maxDose = Math.max(1, ...ranked.map((venue) => venue.totalUg));
  const fetched = day && istStamp(day.fetchedAt);
  const grid = day?.sites[compared.id]?.grid;
  const sameCell = grid?.length === 2 ? nearbyTies.filter(({ id }) =>
    grid.every((coordinate, index) => coordinate === day?.sites[id]?.grid?.[index])) : [];
  const showCleanerTime = bestTime && bestTime.savingsUg >= 1 && bestTime.bestStartMinute !== current.startMinute;

  const drills = compared.activities.map((drill) => ({
    drill,
    other: reference?.activities.find(({ id }) => id === drill.id),
  }));
  const drillScale = Math.max(1, ...drills.flatMap(({ drill, other }) => [drill.inhaledUg, other?.inhaledUg ?? 0]));
  const largestGap = lower ? drills.reduce<(typeof drills)[number] | undefined>((top, row) => {
    const gap = (row.other?.inhaledUg ?? 0) - row.drill.inhaledUg;
    return gap > 0 && (!top || gap > (top.other?.inhaledUg ?? 0) - top.drill.inhaledUg) ? row : top;
  }, undefined) : undefined;

  let title = 'Your ground’s exposure';
  let verdict = 'The next useful move is testing a different start time at this ground.';
  if (preferred) {
    title = 'Why switch to ' + preferred.name + '?';
    verdict = 'Extra dust is a strange thing to add to the team sheet.';
  } else if (nearbyTies.length) {
    title = 'Why keep ' + current.name + '?';
    verdict = 'Same air scorecard. A cross-town commute would be an impressive way to save almost nothing.';
  } else if (reference) {
    title = 'Why keep ' + current.name + '?';
    verdict = 'For once, the lowest total on the scoreboard is exactly what you want.';
  }

  return (
    <article className="sgd-science-brief" aria-labelledby="ground-verdict" data-slot="ground-science-brief">
      <header className="sgd-science-head">
        <div>
          <span className="co-eyebrow">{istClock(current.startMinute)}–{istClock(current.endMinute)} IST · {current.totalMinutes} min</span>
          <h3 id="ground-verdict">{title}</h3>
        </div>
      </header>

      <figure className="sgd-dose-chart">
        <figcaption>Estimated PM2.5 inhaled per session · lower is better</figcaption>
        <ul className="sgd-ground-bars">
          {ranked.map((venue) => (
            <li key={venue.id} className={'sgd-bar-row' + (venue.isCurrent ? ' is-current' : '')}>
              <span className="sgd-bar-name">
                {venue.name}
                {venue.isCurrent && <small>Selected</small>}
                {nearLowest.length > 1 && nearLowest.includes(venue) && <small>Near lowest</small>}
              </span>
              <span className="sgd-bar-val">{formatUg(venue.totalUg)} µg</span>
              <div className="sgd-bar-track" aria-hidden="true">
                <i className={'is-' + venue.tier} style={{ width: 100 * venue.totalUg / maxDose + '%' }} />
              </div>
            </li>
          ))}
        </ul>
      </figure>

      <section className="sgd-decision-proof" aria-labelledby="ground-proof">
        <h4 id="ground-proof">The evidence behind the call</h4>
        <p className="sgd-verdict-aside">{verdict}</p>
        {nearbyTies.length > 0 && (
          <p>
            <strong>{compared.name} ({formatUg(compared.totalUg)} µg)</strong> is in the lowest-dose group with{' '}
            {nearbyTies.map((venue) => venue.name + ' (' + formatUg(venue.totalUg) + ' µg)').join(' and ')}.
            The group is separated by less than {VENUE_TIE_MARGIN_UG} µg, the planner’s threshold for suggesting a ground switch.
            {sameCell.length > 0 && <> {compared.name} shares a CAMS grid cell with {sameCell.map(({ name }) => name).join(' and ')}.</>}
          </p>
        )}
        {reference && (
          <p>
            <strong>{formatUg(compared.totalUg)} µg at {compared.name}</strong> versus{' '}
            <strong>{formatUg(reference.totalUg)} µg at {reference.name}</strong>.
            {lower && <> That’s <strong>{formatUg(difference)} µg ({formatUg(100 * difference / reference.totalUg)}%) less</strong> for the same session.</>}{' '}
            Average PM2.5 is {compared.avgPm25} versus {reference.avgPm25} µg/m³.
          </p>
        )}

        <figure className="sgd-drill-chart">
          <figcaption>Where the dose comes from · estimated µg by drill</figcaption>
          <p className="sgd-proof-key">
            <span className="sgd-proof-focus">{compared.name}</span>
            {reference && <span className="sgd-proof-reference">{reference.name}</span>}
          </p>
          <ul>
            {drills.map(({ drill, other }) => (
              <li key={drill.id}>
                <span>{drill.label} <small>{drill.minutes} min · {drill.ventilationLpm} L/min</small></span>
                <div className="sgd-drill-value sgd-proof-focus" role="img" aria-label={compared.name + ', ' + formatUg(drill.inhaledUg) + ' micrograms'}>
                  <span aria-hidden="true" style={{ width: 100 * drill.inhaledUg / drillScale + '%' }} />
                  <b aria-hidden="true">{formatUg(drill.inhaledUg)} µg</b>
                </div>
                {other && reference && (
                  <div className="sgd-drill-value sgd-proof-reference" role="img" aria-label={reference.name + ', ' + formatUg(other.inhaledUg) + ' micrograms'}>
                    <span aria-hidden="true" style={{ width: 100 * other.inhaledUg / drillScale + '%' }} />
                    <b aria-hidden="true">{formatUg(other.inhaledUg)} µg</b>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </figure>
        {largestGap?.other && (
          <p>
            <strong>{largestGap.drill.label} accounts for the biggest difference.</strong> From{' '}
            {istClock(largestGap.drill.startMinute)} to {istClock(largestGap.drill.endMinute)} IST, it adds{' '}
            {formatUg(largestGap.drill.inhaledUg)} µg at {compared.name} and {formatUg(largestGap.other.inhaledUg)} µg at {reference?.name}.
          </p>
        )}
        {showCleanerTime && (
          <p className="sgd-proof-time">
            <strong>Same ground, different hour.</strong> At {current.name}, starting at {istClock(bestTime.bestStartMinute)} IST
            brings the estimate from {formatUg(current.totalUg)} to {formatUg(bestTime.bestTotalUg)} µg with the same lineup.
          </p>
        )}

        <div className="sgd-proof-method">
          <h5>How we handled the hard part</h5>
          <p>
            We run the same lineup, start time and minutes at every ground. For each drill, we multiply{' '}
            {mode === 'hourly' ? 'PM2.5 during the drill' : 'PM2.5 at the saved start time'} by the assumed breathing rate and minutes,
            then add the drill doses in µg. The calculation keeps a long net session and a short sprint comparable on one dose scale.
          </p>
          {day?.kind === 'forecast' && fetched && (
            <p>
              <strong>CAMS Global via Open-Meteo</strong> · retrieved {formatDateHeader(fetched.slice(0, 10)).dayMonth} at{' '}
              {fetched.slice(11, 16)} IST. The roughly 45 km grid supports regional comparisons. Grounds can share a cell,
              and pitch-level differences remain unresolved. <a href="https://open-meteo.com/en/docs/air-quality-api">Source and resolution</a>
            </p>
          )}
          {day?.kind === 'recorded' && (
            <p><strong>CPCB / KSPCB via OpenAQ.</strong> Hourly readings from nearby monitoring stations serve as proxies for the grounds.</p>
          )}
          <h5>What held up on unseen monitors</h5>
          <p>
            Our independent monitor model cut PM2.5 error (RMSE) from <strong>40.64 to 29.92 µg/m³</strong>{' '}
            on 1,198 stale-and-distant cases against the nearest-reading baseline. Its 80% intervals covered
            80.7% of 2,709 held-out cases. It abstained on all 2,050 non-tied pairs, so the ranking above
            uses the practice-session dose estimates. <a href={evidenceUrl}>Held-out results and reproducible data</a>
          </p>
        </div>
      </section>
    </article>
  );
}
