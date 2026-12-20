import { memo, useEffect, useState, type ReactNode } from 'react';
import type { ConcentrationPoint, EstimationMode } from '@cleanair/contracts/constants';
import type { IndiaCity } from '@cleanair/contracts/india';
import type { VenueAlert, VenueAssessment, VenueBestTime } from '@cleanair/core';
import type { Day } from '@cleanair/forecast';
import { doseGap, hasMeaningfulGap } from '../../lib/engineAdapter';
import { GroundDecisionBrief } from '../GroundDecisionBrief/GroundDecisionBrief';
import { formatDateHeader, formatUg, istClock } from '../../lib/format';
import { StartTimeControl } from '../StartTimeControl/StartTimeControl';
import './SafeGroundsDashboard.css';
interface SafeGroundsDashboardProps {
  captainName: string;
  city: IndiaCity;
  date: string;
  loadingCity: boolean;
  cityError: string | null;
  availableDates: string[];
  startMinute: number;
  durationMinutes: number;
  activePoints: ConcentrationPoint[];
  ranked: VenueAssessment[];
  day?: Day;
  mode: EstimationMode;
  bestTime?: VenueBestTime | null;
  safeCount: number;
  current: VenueAssessment | undefined;
  alert: VenueAlert | null;
  limitMessage: string | null;
  tempC?: number | null;
  trainingLineup?: ReactNode;
  onSelectVenue: (venueId: string) => void;
  onChangeStart: (minute: number) => void;
  onChangeDuration: (minutes: number) => void;
  onSelectDate: (date: string) => void;
  onOpenCityDrawer: () => void;
  onOpenClockPicker: () => void;
  onEditProfile: () => void;
  onRetryCity: () => void;
}

const DURATION_CHIPS = [60, 90, 120, 150, 180, 240];

function ScoreRing({ score, tier }: { score: number; tier: VenueAssessment['tier'] }) {
  const r = 24;
  const c = 2 * Math.PI * r;
  const offset = c - (score / 100) * c;
  return (
    <div className={`sgd-ring is-${tier}`} aria-label={`Exposure score ${score} out of 100`}>
      <svg viewBox="0 0 60 60" aria-hidden="true">
        <circle cx="30" cy="30" r={r} className="sgd-ring-bg" />
        <circle
          cx="30"
          cy="30"
          r={r}
          className="sgd-ring-fill"
          strokeDasharray={c}
          strokeDashoffset={offset}
        />
      </svg>
      <strong>{score}</strong>
    </div>
  );
}

export const SafeGroundsDashboard = memo(function SafeGroundsDashboard({
  captainName,
  city,
  date,
  loadingCity,
  cityError,
  availableDates,
  startMinute,
  durationMinutes,
  activePoints,
  ranked,
  day,
  mode,
  bestTime,
  safeCount,
  current,
  alert,
  limitMessage,
  tempC,
  trainingLineup,
  onSelectVenue,
  onChangeStart,
  onChangeDuration,
  onSelectDate,
  onOpenCityDrawer,
  onOpenClockPicker,
  onEditProfile,
  onRetryCity,
}: SafeGroundsDashboardProps) {
  const greetingName = captainName.trim() ? `Capt. ${captainName.trim()}` : 'Skipper';
  const maxDurationAllowed = Math.min(240, Math.max(30, 1440 - startMinute));

  const best = ranked[0];
  const preferred = current && best && hasMeaningfulGap(current, best) ? best : undefined;

  const comparisonKey = JSON.stringify([
    city.id, date, startMinute, mode, day?.fetchedAt,
    current?.activities.map(({ id, minutes }) => [id, minutes]),
  ]);
  const [lastSwitch, setLastSwitch] = useState<{ key: string; from: string; to: string }>();
  useEffect(() => setLastSwitch(undefined), [comparisonKey]);

  const previous = lastSwitch?.key === comparisonKey && lastSwitch.to === current?.id
    ? ranked.find(({ id }) => id === lastSwitch.from) : undefined;

  function selectVenue(id: string) {
    if (current && id !== current.id) setLastSwitch({ key: comparisonKey, from: current.id, to: id });
    onSelectVenue(id);
  }

  return (
    <section className="sgd" aria-label="Safe grounds dashboard" data-slot="safe-grounds-dashboard">
      <div className="sgd-topbar">
        <div className="sgd-greeting">
          <h1>
            {greetingName}&apos;s ground check — <b>{city.name}</b>
          </h1>
          <p className="sgd-sub">
            {city.region} ({city.regionKind === 'ut' ? 'Union Territory' : 'State'}) ·{' '}
            {istClock(startMinute)} IST · {durationMinutes} min session
          </p>
        </div>

        <div className="sgd-top-actions">
          <button type="button" className="co-btn-secondary" onClick={onOpenCityDrawer}>
            Change city / UT
          </button>
          <button type="button" className="co-btn-secondary" onClick={onOpenClockPicker}>
            Clock picker
          </button>
          <button type="button" className="co-btn-secondary" onClick={onEditProfile}>
            Edit name
          </button>
        </div>
      </div>

      {!loadingCity && !cityError && (
        <section className="sgd-date-panel" aria-label="Practice dates" data-slot="date-selection-panel">
          <h2>{formatDateHeader(date).fullLabel}</h2>
          {availableDates.length > 0 && (
            <div className="sgd-date-strip" role="group" aria-label="Choose a practice date">
              {availableDates.map((ymd) => {
                const info = formatDateHeader(ymd);
                const selected = ymd === date;
                return (
                  <button key={ymd} type="button" aria-pressed={selected} data-date-card={ymd}
                    className={`sgd-day-card${selected ? ' is-selected' : ''}`}
                    onClick={() => onSelectDate(ymd)}>
                    <span className="sgd-day-weekday">{info.weekdayShort}</span>{' '}
                    <strong>{info.dayMonth}</strong><span className="co-sr-only"> {ymd.slice(0, 4)}</span>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      )}

      {loadingCity ? (
        <div className="sgd-status-card" role="status">
          <strong>Loading practice dates for {city.name}…</strong>
          <p>Fetching hourly air-quality and weather data.</p>
        </div>
      ) : cityError ? (
        <div className="sgd-status-card is-error" role="alert">
          <strong>Practice data unavailable for {city.name}</strong>
          <p>{cityError}</p>
          <div className="sgd-status-actions">
            <button type="button" className="co-btn-primary" onClick={onRetryCity}>
              Try again
            </button>

          </div>
        </div>
      ) : (
        <>
          <div className="sgd-summary-strip">
            <div className={`sgd-safe-count ${safeCount > 0 ? 'has-safe' : 'no-safe'}`}>
              <span className="sgd-dot" aria-hidden="true" />
              <strong>
                {safeCount} of {ranked.length} {ranked.length === 1 ? 'ground' : 'grounds'} in the lower exposure tiers
              </strong>
              <span>
                at {istClock(startMinute)} IST for {durationMinutes} min
              </span>
            </div>
            {current && (
              <div className={`sgd-hero-risk is-${current.tier}`}>
                <small>Selected dose index</small>
                <strong>{current.riskPct}%</strong>
                <span>{current.tier === 'safe' || current.tier === 'playable' ? 'Lower estimated dose' : 'Higher estimated dose'}</span>
              </div>
            )}
          </div>

          {(alert?.kind === 'shift-time' || preferred) && (
            <div className="sgd-alert" role="status" data-slot="venue-alert">
              <div className="sgd-alert-head">
                <span aria-hidden="true">⚠</span>
                <strong>{alert?.kind === 'shift-time' ? alert.headline : `Lower exposure at ${istClock(startMinute)} IST`}</strong>
              </div>
              {alert?.kind === 'shift-time' && <p>{alert.comment}</p>}
              {preferred && current && (
                <p>At {istClock(startMinute)} IST, <strong>{preferred.name}</strong> is a lower-dose option
                  for this session ({formatUg(doseGap(current, preferred))} µg less than your selection).</p>
              )}
              <div className="sgd-alert-options">
                {preferred && (
                  <button type="button" className="sgd-alert-btn" onClick={() => selectVenue(preferred.id)}>
                    Switch to {preferred.name}
                  </button>
                )}
                {alert?.kind === 'shift-time' && alert.bestStartMinute !== undefined && (
                  <button type="button" className="sgd-alert-btn"
                    onClick={() => onChangeStart(alert.bestStartMinute!)}>
                    Shift to {istClock(alert.bestStartMinute)} IST (−{alert.deltaPct}% dose)
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="sgd-grid">
            <div className="sgd-venues" aria-label="Ranked venues">
              <div className="sgd-col-head">
                <h2>Available grounds</h2>
                <small>Lowest estimated dose first</small>
              </div>
              <div className="sgd-venue-list">
                {ranked.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    className={`sgd-venue-card is-${v.tier}${v.isCurrent ? ' is-current' : ''}`}
                    aria-pressed={v.isCurrent}
                    data-venue-id={v.id}
                    onClick={() => selectVenue(v.id)}
                  >
                    <ScoreRing score={v.score} tier={v.tier} />
                    <div className="sgd-venue-body">
                      <div className="sgd-venue-top">
                        <span className="sgd-rank">#{v.rank}</span>
                        <strong>{v.name}</strong>
                        <div className="sgd-badges">
                          {preferred?.id === v.id && <span className="sgd-badge is-prescribed">★ Preferred</span>}
                          {v.isCurrent && <span className="sgd-badge is-selected">Selected</span>}
                        </div>
                      </div>
                      <p className="sgd-venue-summary">{v.summary}</p>
                      <div className="sgd-venue-metrics">
                        <span className={`sgd-risk-pill is-${v.tier}`}>
                          Dose index: <b>{v.riskPct}%</b>
                        </span>
                        <span>~{formatUg(v.totalUg)} µg inhaled</span>
                        <span>{v.avgPm25} µg/m³ avg PM2.5</span>
                        {v.windKmh !== null && <span>{Math.round(v.windKmh)} km/h wind</span>}
                      </div>
                      <small className="sgd-venue-setting">{v.setting}</small>
                    </div>
                  </button>
                ))}
              </div>

              {current && durationMinutes > 0 && (
                <GroundDecisionBrief current={current} ranked={ranked} preferred={preferred}
                  previous={previous} day={day} mode={mode} bestTime={bestTime} onSelectVenue={selectVenue} />
              )}
            </div>

            <div className="sgd-control-column">
              <aside className="sgd-control-tab" aria-label="Time and play duration controls">
                <div className="sgd-col-head">
                  <h2>Time &amp; play-time control</h2>
                  <small>Updates with your plan</small>
                </div>

                {current && (
                  <div className="sgd-live-stats">
                    <div>
                      <span>Dose index</span>
                      <strong className={`is-${current.tier}`}>{current.riskPct}%</strong>
                    </div>
                    <div>
                      <span>Exposure score</span>
                      <strong>
                        {current.score}
                        <small>/100</small>
                      </strong>
                    </div>
                    <div>
                      <span>Est. inhaled</span>
                      <strong>
                        {formatUg(current.totalUg)}
                        <small> µg</small>
                      </strong>
                    </div>
                    <div>
                      <span>Weather</span>
                      <strong>
                        {tempC !== null && tempC !== undefined ? `${Math.round(tempC)}°C` : '—'}
                        <small>{current.windKmh !== null ? ` · ${Math.round(current.windKmh)} km/h` : ''}</small>
                      </strong>
                    </div>
                  </div>
                )}

                <div className="sgd-duration-box">
                  <div className="sgd-duration-head">
                    <label htmlFor="sgd-duration-slider">Extend play time</label>
                    <strong>{durationMinutes} min</strong>
                  </div>
                  <input
                    id="sgd-duration-slider"
                    data-slot="duration-slider"
                    type="range"
                    min={30}
                    max={240}
                    step={15}
                    value={durationMinutes}
                    aria-valuetext={`${durationMinutes} minutes practice session`}
                    onChange={(e) => onChangeDuration(Number(e.target.value))}
                  />
                  <div className="sgd-duration-chips" role="group" aria-label="Quick durations">
                    {DURATION_CHIPS.map((m) => (
                      <button
                        key={m}
                        type="button"
                        className={durationMinutes === m ? 'is-active' : ''}
                        disabled={m > maxDurationAllowed && startMinute === 0}
                        onClick={() => onChangeDuration(m)}
                      >
                        {m}m
                      </button>
                    ))}
                  </div>
                </div>

                <div className="sgd-rail-wrap">
                  <StartTimeControl
                    startMinute={startMinute}
                    totalMinutes={durationMinutes}
                    mass={current?.totalUg ?? 0}
                    limitMessage={limitMessage}
                    points={activePoints}
                    onChange={onChangeStart}
                  />
                </div>

                <p className="sgd-footnote">
                  The dose index shows the session dose as a percentage of 750 µg, capped at 100%. Lower percentages represent lower estimated exposure.
                </p>
              </aside>
              {trainingLineup && <div className="sgd-lineup-slot">{trainingLineup}</div>}
            </div>
          </div>
        </>
      )}
    </section>
  );
});
