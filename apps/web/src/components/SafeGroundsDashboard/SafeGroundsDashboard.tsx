import { memo, type ReactNode } from 'react';
import type { ConcentrationPoint } from '@cleanair/contracts/constants';
import type { IndiaCity } from '@cleanair/contracts/india';
import type { VenueAlert, VenueAssessment } from '@cleanair/core';
import { addDaysYmd, formatDateHeader, formatUg, istClock } from '../../lib/format';
import { StartTimeControl } from '../StartTimeControl/StartTimeControl';
import './SafeGroundsDashboard.css';
import { GroundComparisonPanel } from './GroundComparisonPanel';

export interface DateOptionMeta {
  date: string;
  kind: 'forecast' | 'recorded';
}

interface SafeGroundsDashboardProps {
  captainName: string;
  city: IndiaCity;
  date: string;
  sourceLabel: string;
  loadingCity: boolean;
  cityError: string | null;
  availableDates: DateOptionMeta[];
  startMinute: number;
  durationMinutes: number;
  activePoints: ConcentrationPoint[];
  ranked: VenueAssessment[];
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
  onSwitchToBengaluru: () => void;
}

const DURATION_CHIPS = [60, 90, 120, 150, 180, 240];

function ScoreRing({ score, tier }: { score: number; tier: VenueAssessment['tier'] }) {
  const r = 24;
  const c = 2 * Math.PI * r;
  const offset = c - (score / 100) * c;
  return (
    <div className={`sgd-ring is-${tier}`} aria-label={`Safety score ${score} out of 100`}>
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
  sourceLabel,
  loadingCity,
  cityError,
  availableDates,
  startMinute,
  durationMinutes,
  activePoints,
  ranked,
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
  onSwitchToBengaluru,
}: SafeGroundsDashboardProps) {
  const greetingName = captainName.trim() ? `Capt. ${captainName.trim()}` : 'Skipper';
  const maxDurationAllowed = Math.min(240, Math.max(30, 1440 - startMinute));

  const dateLookup = new Map(availableDates.map((d) => [d.date, d]));
  const forecastDates = availableDates
    .filter((d) => d.kind === 'forecast')
    .map((d) => d.date)
    .sort();
  const recordedDates = availableDates
    .filter((d) => d.kind === 'recorded')
    .map((d) => d.date)
    .sort()
    .reverse();

  const currentMeta = dateLookup.get(date);
  const currentInfo = formatDateHeader(date);
  const showForecastHorizon = forecastDates.length > 0 && (currentMeta?.kind !== 'recorded' || recordedDates.length === 0);
  const stripAnchor = showForecastHorizon
    ? forecastDates[0]!
    : availableDates.some((d) => d.date === date)
      ? addDaysYmd(date, -2)
      : addDaysYmd(date, 0);
  const horizonDays = Array.from({ length: 5 }, (_, idx) => addDaysYmd(stripAnchor, idx));
  const activeHorizonCount = horizonDays.filter((d) => dateLookup.has(d)).length;

  return (
    <section className="sgd" aria-label="Safe grounds dashboard" data-slot="safe-grounds-dashboard">
      <div className="sgd-topbar">
        <div className="sgd-greeting">
          <span className="co-eyebrow">
            {sourceLabel} · {date}
          </span>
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
        <section
          className="sgd-date-panel"
          aria-label="Prediction date and day selection"
          data-slot="date-selection-panel"
        >
        <div className="sgd-date-header">
          <div className="sgd-date-display">
            <span className="co-eyebrow">
              {currentMeta?.kind === 'recorded'
                ? 'Displaying recorded CPCB / KSPCB day'
                : 'Displaying model prediction date & day'}
            </span>
            <div className="sgd-date-title-row">
              <strong>{currentInfo.fullLabel}</strong>
              <span className={`sgd-date-kind-pill is-${currentMeta?.kind ?? 'forecast'}`}>
                {currentMeta?.kind === 'recorded' ? 'Recorded Archive' : 'Model Prediction'}
              </span>
            </div>
          </div>

          <div className="sgd-date-controls">
            <span className="sgd-horizon-note">
              {showForecastHorizon
                ? `${forecastDates.length} ${forecastDates.length === 1 ? 'day' : 'days'} predicted for ${city.name} · later dates blacked out`
                : `${activeHorizonCount} recorded ${activeHorizonCount === 1 ? 'day' : 'days'} in this week window · missing days blacked out`}
            </span>
            {currentMeta?.kind === 'recorded' && forecastDates.length > 0 && (
              <button
                type="button"
                className="sgd-forecast-jump"
                onClick={() => onSelectDate(forecastDates[forecastDates.length > 1 ? 1 : 0]!)}
              >
                Switch to live {forecastDates.length}-day model forecast →
              </button>
            )}
            {recordedDates.length > 1 && (
              <label className="sgd-date-wrap">
                <span>Past archive:</span>
                <select
                  aria-label="Select recorded archive date"
                  value={date}
                  onChange={(e) => onSelectDate(e.target.value)}
                >
                  {forecastDates.length > 0 && (
                    <optgroup label="Live model prediction dates">
                      {forecastDates.map((d) => (
                        <option key={d} value={d}>
                          {d} · {formatDateHeader(d).weekdayShort} (Model)
                        </option>
                      ))}
                    </optgroup>
                  )}
                  <optgroup label="Recorded archive dates">
                    {recordedDates.map((d) => (
                      <option key={d} value={d}>
                        {d} · {formatDateHeader(d).weekdayShort} (Recorded)
                      </option>
                    ))}
                  </optgroup>
                </select>
              </label>
            )}
          </div>
        </div>

        <div className="sgd-date-strip" role="group" aria-label="Selectable dates vs blacked out horizon">
          {horizonDays.map((ymd) => {
            const meta = dateLookup.get(ymd);
            const info = formatDateHeader(ymd);
            const selected = ymd === date;
            const available = Boolean(meta);
            return (
              <button
                key={ymd}
                type="button"
                disabled={!available}
                aria-disabled={!available}
                aria-pressed={selected}
                data-date-card={ymd}
                data-blackout={available ? 'false' : 'true'}
                className={`sgd-day-card${selected ? ' is-selected' : ''}${available ? '' : ' is-blackout'}`}
                onClick={() => {
                  if (available) onSelectDate(ymd);
                }}
              >
                <span className="sgd-day-weekday">{info.weekdayShort}</span>
                <strong>{info.dayMonth}</strong>
                <small>
                  {!available
                    ? 'Blacked out · No record'
                    : selected
                      ? `Selected · ${meta!.kind === 'recorded' ? 'Recorded' : 'Forecast'}`
                      : meta!.kind === 'recorded'
                        ? 'Recorded data'
                        : 'Model ready'}
                </small>
              </button>
            );
          })}
        </div>
        </section>
      )}

      {loadingCity ? (
        <div className="sgd-status-card" role="status">
          <strong>Loading live CAMS air-quality forecast for {city.name}…</strong>
          <p>Fetching hourly PM2.5 and weather across all {city.venues.length} grounds in {city.name}.</p>
        </div>
      ) : cityError ? (
        <div className="sgd-status-card is-error" role="alert">
          <strong>Live forecast unavailable for {city.name}</strong>
          <p>{cityError} We never substitute made-up readings for live air data.</p>
          <div className="sgd-status-actions">
            <button type="button" className="co-btn-primary" onClick={onRetryCity}>
              Retry live fetch
            </button>
            <button type="button" className="co-btn-secondary" onClick={onSwitchToBengaluru}>
              View Bengaluru recorded archive
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="sgd-summary-strip">
            <div className={`sgd-safe-count ${safeCount > 0 ? 'has-safe' : 'no-safe'}`}>
              <span className="sgd-dot" aria-hidden="true" />
              <strong>
                {safeCount} of {ranked.length} {ranked.length === 1 ? 'ground' : 'grounds'} safe to play
              </strong>
              <span>
                at {istClock(startMinute)} IST for {durationMinutes} min
              </span>
            </div>
            {current && (
              <div className={`sgd-hero-risk is-${current.tier}`}>
                <small>Selected risk</small>
                <strong>{current.riskPct}%</strong>
                <span>{current.tierLabel}</span>
              </div>
            )}
          </div>

          {current && currentMeta?.kind === 'forecast' && (
            <GroundComparisonPanel city={city} venue={current.id} date={date} start={startMinute} />
          )}
          {alert && (alert.kind === 'shift-time' || currentMeta?.kind !== 'forecast') && (
            <div className="sgd-alert" role="alert" data-slot="venue-alert">
              <div className="sgd-alert-head">
                <span aria-hidden="true">⚠</span>
                <strong>{alert.headline}</strong>
              </div>
              <p>{alert.comment}</p>
              <div className="sgd-alert-options">
                {alert.kind === 'switch-venue' &&
                  alert.options.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      className="sgd-alert-btn"
                      onClick={() => onSelectVenue(opt.id)}
                    >
                      Switch to {opt.name} · Score {opt.score} ({opt.riskPct}% risk)
                    </button>
                  ))}
                {alert.kind === 'shift-time' && alert.bestStartMinute !== undefined && (
                  <button
                    type="button"
                    className="sgd-alert-btn"
                    onClick={() => onChangeStart(alert.bestStartMinute!)}
                  >
                    Shift to {istClock(alert.bestStartMinute)} IST (−{alert.deltaPct}% risk)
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
                    onClick={() => onSelectVenue(v.id)}
                  >
                    <ScoreRing score={v.score} tier={v.tier} />
                    <div className="sgd-venue-body">
                      <div className="sgd-venue-top">
                        <span className="sgd-rank">#{v.rank}</span>
                        <strong>{v.name}</strong>
                        <div className="sgd-badges">
                          {v.isPrescribed && currentMeta?.kind !== 'forecast' && <span className="sgd-badge is-prescribed">★ Best pick</span>}
                          {v.isCurrent && <span className="sgd-badge is-selected">Selected</span>}
                        </div>
                      </div>
                      <p className="sgd-venue-summary">{v.summary}</p>
                      <div className="sgd-venue-metrics">
                        <span className={`sgd-risk-pill is-${v.tier}`}>
                          Inhaled risk: <b>{v.riskPct}%</b>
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

              {current && (
                <article
                  className="sgd-science-brief"
                  aria-label="Why this ground and how metrics are calculated"
                  data-slot="ground-science-brief"
                >
                  <header className="sgd-science-head">
                    <div>
                      <span className="co-eyebrow">
                        Why this ground &amp; calculation brief · {istClock(current.startMinute)}–
                        {istClock(current.endMinute)} IST
                      </span>
                      <h3>
                        {current.rank === 1 && !current.sameGridShare && currentMeta?.kind !== 'forecast'
                          ? `Why ${current.name} is today's cleaner pick`
                          : current.sameGridShare
                            ? `How ${current.name} scores at ${istClock(current.startMinute)} IST`
                            : `How ${current.name} compares right now`}
                      </h3>
                    </div>
                    <span className={`sgd-tier-tag is-${current.tier}`}>{current.tierLabel}</span>
                  </header>

                  <p className="sgd-plain-verdict">
                    {current.sameGridShare ? (
                      <>
                        Every ground in <strong>{city.name}</strong> sits inside the same regional air grid right
                        now (<strong>{current.avgPm25} µg/m³</strong> PM2.5), giving an estimated{' '}
                        <strong>{formatUg(current.totalUg)} µg</strong> session intake. Timing matters most here —
                        shifting earlier or cutting high-sprint duration trims lung load immediately.
                      </>
                    ) : current.rank === 1 && current.deltaVsWorstPct > 0 ? (
                      <>
                        Playing at <strong>{current.name}</strong> exposes your squad to roughly{' '}
                        <strong>{formatUg(current.totalUg)} µg</strong> of fine PM2.5 dust —{' '}
                        <strong>{current.deltaVsWorstPct}% less pollution entering your lungs</strong> (~
                        {formatUg(current.deltaVsWorstUg)} µg saved) compared to{' '}
                        {ranked.at(-1)?.name ?? 'the busiest ground'}. {current.dispersionNote}
                      </>
                    ) : ranked[0] ? (
                      <>
                        At this hour, <strong>{current.name}</strong> delivers ~
                        <strong>{formatUg(current.totalUg)} µg</strong> of inhaled PM2.5 — that&apos;s{' '}
                        <strong>+{formatUg(current.deltaVsBestUg)} µg</strong> (+
                        {current.deltaVsBestPct}%) more dust than top-ranked{' '}
                        <strong>{ranked[0].name}</strong> (~{formatUg(ranked[0].totalUg)} µg).{' '}
                        {current.dispersionNote}
                      </>
                    ) : (
                      current.dispersionNote
                    )}
                  </p>

                  <div className="sgd-factor-grid" aria-label="Atmospheric and exposure inputs">
                    <div className="sgd-factor-card">
                      <span>Fine dust (PM2.5)</span>
                      <strong>{current.avgPm25} µg/m³</strong>
                      <small>WHO 24h ref: 15 µg/m³</small>
                    </div>
                    <div className="sgd-factor-card">
                      <span>Wind dispersion</span>
                      <strong>
                        {current.windKmh !== null ? `${Math.round(current.windKmh)} km/h` : '—'}
                      </strong>
                      <small>
                        {current.windKmh === null
                          ? 'Unavailable'
                          : current.windKmh >= 14
                            ? 'Breezy · clears plume'
                            : current.windKmh <= 5
                              ? 'Calm · slow dilution'
                              : 'Steady airflow'}
                      </small>
                    </div>
                    <div className="sgd-factor-card">
                      <span>Mixing ceiling (PBL)</span>
                      <strong>
                        {current.boundaryLayerM !== null
                          ? `${Math.round(current.boundaryLayerM)} m`
                          : current.tempC !== null
                            ? `${Math.round(current.tempC)}°C`
                            : '—'}
                      </strong>
                      <small>
                        {current.boundaryLayerM !== null
                          ? current.boundaryLayerM >= 900
                            ? 'High open air column'
                            : current.boundaryLayerM < 450
                              ? 'Shallow thermal lid'
                              : 'Moderate mixing depth'
                          : 'Ambient temperature'}
                      </small>
                    </div>
                    <div className="sgd-factor-card">
                      <span>Humidity &amp; rain</span>
                      <strong>
                        {current.humidityPct !== null ? `${Math.round(current.humidityPct)}%` : '—'}
                        {current.rainMm !== null ? ` · ${current.rainMm.toFixed(1)} mm` : ''}
                      </strong>
                      <small>
                        {current.rainMm !== null && current.rainMm > 0.2
                          ? 'Rain washes dust down'
                          : 'No wet deposition'}
                      </small>
                    </div>
                  </div>

                  <div className="sgd-formula-box">
                    <div className="sgd-formula-head">
                      <strong>Transparent calculation: Dose = Σ PM2.5(t) × Breathing Rate × Duration</strong>
                      <code>
                        {formatUg(current.totalUg)} µg ÷ 750 µg = {current.riskPct}% risk → Score{' '}
                        {current.score}/100
                      </code>
                    </div>
                    <div className="sgd-drill-pills" aria-label="Per-drill lung intake breakdown">
                      {current.activities.map((a) => (
                        <div key={a.id} className="sgd-drill-pill">
                          <span>{a.label}</span>
                          <strong>{formatUg(a.inhaledUg)} µg</strong>
                          <small>
                            {a.minutes}m · {a.ventilationLpm} L/min
                          </small>
                        </div>
                      ))}
                    </div>
                    {ranked.length > 1 && (
                      <div className="sgd-ground-bars" aria-label="Ground dose comparison across city">
                        {ranked.map((v) => {
                          const maxUg = Math.max(1, ...ranked.map((x) => x.totalUg));
                          const widthPct = Math.max(10, Math.round((v.totalUg / maxUg) * 100));
                          return (
                            <div key={v.id} className={`sgd-bar-row${v.isCurrent ? ' is-current' : ''}`}>
                              <span className="sgd-bar-name">{v.name}</span>
                              <div className="sgd-bar-track" aria-hidden="true">
                                <i className={`is-${v.tier}`} style={{ width: `${widthPct}%` }} />
                              </div>
                              <span className="sgd-bar-val">{formatUg(v.totalUg)} µg</span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </article>
              )}
            </div>

            <div className="sgd-control-column">
              <aside className="sgd-control-tab" aria-label="Time and play duration controls">
                <div className="sgd-col-head">
                  <h2>Time &amp; play-time control</h2>
                  <small>Updates risk live</small>
                </div>

                {current && (
                  <div className="sgd-live-stats">
                    <div>
                      <span>Inhaled risk</span>
                      <strong className={`is-${current.tier}`}>{current.riskPct}%</strong>
                    </div>
                    <div>
                      <span>Safety score</span>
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
                  Inhaled risk % compares this session&apos;s estimated PM2.5 dose against a fixed 750 µg
                  high-exposure benchmark so extending play time or editing drill minutes below updates risk in
                  real time. Breathing rates are illustrative, not medical advice.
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
