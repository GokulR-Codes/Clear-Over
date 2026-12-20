import type { EstimationMode } from '@cleanair/contracts';
import type { VenueAssessment, VenueBestTime } from '@cleanair/core';
import type { Day } from '@cleanair/forecast';
import { doseGap, hasMeaningfulGap } from '../../lib/engineAdapter';
import { formatPct, formatUg, istClock } from '../../lib/format';
import { DrillDoseChart, GroundDoseChart } from './DoseCharts';
import { EvidenceSources } from './EvidenceSources';
import './GroundDecisionBrief.css';

interface Props {
  current: VenueAssessment;
  ranked: VenueAssessment[];
  preferred?: VenueAssessment;
  previous?: VenueAssessment;
  day?: Day;
  mode: EstimationMode;
  bestTime?: VenueBestTime | null;
  onSelectVenue: (id: string) => void;
}

export function GroundDecisionBrief({ current, ranked, preferred, previous, day, mode, bestTime, onSelectVenue }: Props) {
  const best = ranked[0]!;
  const focus = preferred ?? current;
  const lowestGroup = ranked.filter((venue) => !hasMeaningfulGap(venue, best));
  const tiedAlternatives = lowestGroup.filter((venue) => venue.id !== focus.id);
  const exactTie = tiedAlternatives.every((venue) => venue.totalUg === focus.totalUg);
  const nextHigher = ranked.find((venue) => hasMeaningfulGap(venue, focus));
  const reference = preferred ? current :
    previous && hasMeaningfulGap(previous, focus) ? previous : nextHigher ?? tiedAlternatives[0];
  const gap = reference ? doseGap(reference, focus) : 0;
  const hasAdvantage = reference !== undefined && hasMeaningfulGap(reference, focus);
  const grid = day?.sites[focus.id]?.grid;
  const sameCell = grid?.length === 2 ? tiedAlternatives.filter(({ id }) =>
    grid.every((coordinate, index) => coordinate === day?.sites[id]?.grid?.[index])) : [];
  const showCleanerTime = bestTime && bestTime.savingsUg >= 1 && bestTime.bestStartMinute !== current.startMinute;

  const biggestDrill = hasAdvantage ? focus.activities
    .flatMap((drill) => {
      const other = reference.activities.find(({ id }) => id === drill.id);
      return other ? [{ drill, other, gap: other.inhaledUg - drill.inhaledUg }] : [];
    })
    .sort((a, b) => b.gap - a.gap)[0] : undefined;

  const switchDelta = previous ? doseGap(previous, current) : 0;
  const title = preferred ? 'Why switch to ' + preferred.name + '?' :
    ranked.length > 1 ? 'Why keep ' + current.name + '?' : 'Your ground’s exposure';

  return (
    <article className="sgd-science-brief" aria-labelledby="ground-verdict" data-slot="ground-science-brief">
      <header className="sgd-science-head">
        <p>{istClock(current.startMinute)}–{istClock(current.endMinute)} IST · {current.totalMinutes} minutes</p>
        <h3 id="ground-verdict">{title}</h3>
      </header>

      <GroundDoseChart ranked={ranked} preferred={preferred} previous={previous} lowestGroup={lowestGroup} />

      {previous && (
        <section className="ground-switch-summary" aria-label="What changed when you switched" role="status">
          <h4>What changed when you switched</h4>
          <dl>
            <div>
              <dt>Before · {previous.name}</dt>
              <dd>{formatUg(previous.totalUg)} µg</dd>
            </div>
            <div>
              <dt>After · {current.name}</dt>
              <dd>{formatUg(current.totalUg)} µg</dd>
            </div>
          </dl>
          <p>
            <strong>{switchDelta === 0 ? 'Same estimated dose' :
              formatUg(Math.abs(switchDelta)) + (switchDelta > 0 ? ' µg less' : ' µg more')}</strong>
            {' '}for the same start time and drills.
          </p>
        </section>
      )}

      <section className="sgd-decision-proof" aria-labelledby="ground-proof">
        <h4 id="ground-proof">The evidence behind the call</h4>
        {hasAdvantage && (
          <p className="ground-story-lead">
            {preferred ? 'Switching to ' : 'Playing at '}<strong>{focus.name}</strong> gives you an estimated{' '}
            <strong>{formatUg(gap)} µg ({formatPct(100 * gap / reference.totalUg)}) less</strong> fine dust than{' '}
            {reference.name} over the same session.
          </p>
        )}
        {tiedAlternatives.length > 0 && (
          <p>
            <strong>{focus.name} ({formatUg(focus.totalUg)} µg)</strong>{' '}
            {exactTie ? 'ties with' : 'has nearly the same estimate as'}{' '}
            {tiedAlternatives.map((venue) => venue.name + ' (' + formatUg(venue.totalUg) + ' µg)').join(' and ')}.
            {sameCell.length > 0 && <> It shares a CAMS grid cell with {sameCell.map(({ name }) => name).join(' and ')}.</>}
            {!preferred && ' That’s a good reason to stay put. A cross-town trip to save almost nothing is an impressive use of team transport.'}
          </p>
        )}
        {!reference && <p>This session comes to an estimated <strong>{formatUg(current.totalUg)} µg</strong> at {current.name}.</p>}
        {preferred && !tiedAlternatives.length && <p className="ground-story-aside">Extra dust is a strange thing to add to the team sheet.</p>}

        {reference && (
          <p>
            <strong>Start with the air.</strong> During these drills, average PM2.5 is{' '}
            <strong>{focus.avgPm25} µg/m³ at {focus.name}</strong> and{' '}
            <strong>{reference.avgPm25} µg/m³ at {reference.name}</strong>. Each ground gets the same drills in the same order,
            with the same start and duration.
          </p>
        )}
        {biggestDrill && biggestDrill.gap > 0 && (
          <p>
            <strong>The biggest difference comes during {biggestDrill.drill.label.toLowerCase()}.</strong> That drill contributes{' '}
            {formatUg(biggestDrill.drill.inhaledUg)} µg at {focus.name} and {formatUg(biggestDrill.other.inhaledUg)} µg at{' '}
            {reference?.name}. Longer drills and faster breathing pull in more air, so the same change in air quality can matter more during a sprint.
          </p>
        )}

        <DrillDoseChart focus={focus} reference={reference} />

        {showCleanerTime && (
          <p className="ground-story-time">
            <strong>Same ground, different hour.</strong> At {current.name}, starting at {istClock(bestTime.bestStartMinute)} IST
            brings the estimate to <strong>{formatUg(bestTime.bestTotalUg)} µg</strong> with the same lineup.
          </p>
        )}
        {preferred && (
          <button type="button" className="co-btn-primary ground-story-action" onClick={() => onSelectVenue(preferred.id)}>
            Choose the lower-dose ground
          </button>
        )}
        <EvidenceSources day={day} mode={mode} />
      </section>
    </article>
  );
}
