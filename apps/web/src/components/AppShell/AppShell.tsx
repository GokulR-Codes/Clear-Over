import { grounds, istDate, istStamp, latestRecorded, seriesFor, snapshots, type Day } from '@cleanair/forecast';
import { findIndiaCity, INDIA_CITIES, type IndiaCity } from '@cleanair/contracts/india';
import { Component, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { DEFAULT_ORDER, DEFAULT_START_MINUTE } from '@cleanair/contracts/constants';
import { api } from '../../lib/api';
import {
  buildVenueAlert,
  defaultPlan,
  evaluateCityVenues,
  findBestStartForVenue,
  scalePlanToDuration,
  sessionMinutes,
  simulate,
} from '../../lib/engineAdapter';
import type { ActivityId, EstimationMode, Plan } from '@cleanair/contracts';
import { formatUg, istClock } from '../../lib/format';
import { useAppStore, validDay, LOCAL_PLAN } from '../../state/store';
import { Alerts } from '../Alerts/Alerts';
import {
  CaptainOnboarding,
  loadCaptainProfile,
  saveCaptainProfile,
  type CaptainProfile,
} from '../CaptainOnboarding/CaptainOnboarding';
import { CursorEffects } from '../CursorEffects/CursorEffects';
import { EnvironmentMap } from '../EnvironmentMap/EnvironmentMap';
import { EvidencePanel } from '../EvidencePanel/EvidencePanel';
import { FirstRunGuide } from '../FirstRunGuide/FirstRunGuide';
import { Footer } from '../Footer/Footer';
import { Header } from '../Header/Header';
import { GroundComparisonPanel } from '../SafeGroundsDashboard/GroundComparisonPanel';
import { HazeStage } from '../HazeStage/HazeStage';
import { HowItsCalculated } from '../HowItsCalculated/HowItsCalculated';
import { IndiaLocationDrawer } from '../IndiaLocationDrawer/IndiaLocationDrawer';
import { SafeGroundsDashboard } from '../SafeGroundsDashboard/SafeGroundsDashboard';
import { LightingProvider } from '../TimeOfDayLighting';
import { IntroActive } from '../OpeningSequence/OpeningSequence';
import { SaveShare } from '../SaveShare/SaveShare';
import { ScheduleStudio } from '../ScheduleStudio/ScheduleStudio';
import './AppShell.css';

interface ErrorBoundaryState {
  hasError: boolean;
}

export class AppErrorBoundary extends Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="caw-shell" role="alert">
          <h1>Something went wrong — Reset</h1>
          <button
            type="button"
            className="co-btn-primary"
            onClick={() => {
              try {
                sessionStorage.removeItem(LOCAL_PLAN);
              } catch {
                /* unavailable */
              }
              window.location.assign('/');
            }}
          >
            Reset
          </button>
        </main>
      );
    }
    return this.props.children;
  }
}

export function AppShell() {
  const introActive = useContext(IntroActive);
  const { state, dispatch } = useAppStore();
  const [guideOpen, setGuideOpen] = useState(false);
  const [loading, setLoading] = useState(() => location.pathname.startsWith('/p/'));
  const [mapHighlight, setMapHighlight] = useState<string | null>(null);
  const [captain, setCaptain] = useState<CaptainProfile>(loadCaptainProfile);
  const [onboardingMode, setOnboardingMode] = useState<'identity' | 'time' | null>(() => {
    if (location.pathname.startsWith('/p/')) return null;
    const saved = loadCaptainProfile();
    return saved.completed ? null : 'identity';
  });
  const [cityDrawerOpen, setCityDrawerOpen] = useState(false);
  const [showDetails, setShowDetails] = useState(() => location.pathname.startsWith('/p/'));
  const [cityForecasts, setCityForecasts] = useState<{
    cityId: string;
    days: Day[];
    loading: boolean;
    error: string | null;
    retryNonce: number;
  }>({ cityId: 'bengaluru', days: [], loading: false, error: null, retryNonce: 0 });
  const [today, setToday] = useState(istDate);
  const [loadedCityId, setLoadedCityId] = useState<string>();
  const [indiaPinned, setIndiaPinned] = useState<{ cityId: string; day: Day; mode: EstimationMode }>();
  const [indiaDate, setIndiaDate] = useState<string>('');
  const [indiaVenueId, setIndiaVenueId] = useState<string>('');
  const [indiaStartMinute, setIndiaStartMinute] = useState<number>(() => loadCaptainProfile().startMinute);
  const [indiaMinutes, setIndiaMinutes] = useState<Plan['minutes']>(() => defaultPlan('st-johns', latestRecorded).minutes);
  const [indiaOrder, setIndiaOrder] = useState<ActivityId[]>(() => [...DEFAULT_ORDER]);
  const [indiaLimitMessage, setIndiaLimitMessage] = useState<string | null>(null);
  const fgRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    fgRef.current?.toggleAttribute('inert', onboardingMode !== null || cityDrawerOpen);
  }, [onboardingMode, cityDrawerOpen]);
  const day = state.pinned ?? state.days[state.plan.date]!;
  const recorded = day.kind === 'recorded';

  const activeCity: IndiaCity = useMemo(
    () => findIndiaCity(loadedCityId ?? captain.cityId) ?? INDIA_CITIES[0]!,
    [loadedCityId, captain.cityId],
  );
  const isBengaluru = activeCity.id === 'bengaluru';

  useEffect(() => {
    const refreshDate = () => setToday(istDate());
    const timer = window.setInterval(refreshDate, 30000);
    window.addEventListener('focus', refreshDate);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', refreshDate);
    };
  }, []);

  useEffect(() => {
    if (isBengaluru) {
      setCityForecasts((prev) =>
        prev.cityId === 'bengaluru' && !prev.loading && !prev.error
          ? prev
          : { cityId: 'bengaluru', days: [], loading: false, error: null, retryNonce: prev.retryNonce },
      );
      return;
    }
    const c = new AbortController();
    setCityForecasts((prev) => ({
      cityId: activeCity.id,
      days: prev.cityId === activeCity.id ? prev.days : [],
      loading: true,
      error: null,
      retryNonce: prev.retryNonce,
    }));
    void api.getIndiaForecast(activeCity.id, c.signal).then((res) => {
      if (c.signal.aborted) return;
      const days = res.ok ? res.data.days
        .filter((d) => d.kind === 'forecast' && d.date >= today)
        .sort((a, b) => a.date.localeCompare(b.date)) : [];
      if (days.length > 0) {
        setCityForecasts((prev) => ({
          cityId: activeCity.id,
          days,
          loading: false,
          error: null,
          retryNonce: prev.retryNonce,
        }));
        setIndiaDate((cur) => (days.some((d) => d.date === cur) ? cur : days[0]!.date));
        setIndiaVenueId((cur) =>
          activeCity.venues.some((v) => v.id === cur) ? cur : activeCity.venues[0]!.id,
        );
      } else {
        setCityForecasts((prev) => ({
          cityId: activeCity.id,
          days: [],
          loading: false,
          error: res.ok ? 'No upcoming dates are available.' : res.error.message,
          retryNonce: prev.retryNonce,
        }));
      }
    });
    return () => c.abort();
  }, [activeCity, isBengaluru, cityForecasts.retryNonce, today]);

  const activeGround = useMemo(
    () => state.grounds.find((g) => g.id === state.plan.groundId) ?? state.grounds[0]!,
    [state.grounds, state.plan.groundId],
  );

  const alreadyDefault = useMemo(() => {
    const p = state.plan;
    return (
      p.groundId === grounds[0]!.id &&
      p.date === (Object.values(state.days).filter((d) => d.kind === "forecast" && d.date >= today).map((d) => d.date).sort()[0] ?? latestRecorded) &&
      p.startMinute === DEFAULT_START_MINUTE &&
      state.mode === 'hourly' &&
      p.minutes.warmup === 15 &&
      p.minutes.batting === 45 &&
      p.minutes.fielding === 30 &&
      p.minutes.running === 30 &&
      p.order.every((id, i) => id === DEFAULT_ORDER[i])
    );
  }, [state.plan, state.mode, state.days, today]);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const id = window.location.pathname.match(/^\/p\/([^/]+)$/)?.[1];
    if (id)
      void api.getPlan(id, signal).then((res) => {
        if (signal.aborted) return;
        if (res.ok && res.data?.day && res.data.plan) {
          const { plan, mode, day } = res.data;
          const city = INDIA_CITIES.find((entry) => entry.venues.some((venue) => venue.id === plan.groundId));
          if (city && city.id !== 'bengaluru') {
            setLoadedCityId(city.id);
            setIndiaPinned({ cityId: city.id, day, mode });
            setIndiaDate(plan.date);
            setIndiaVenueId(plan.groundId);
            setIndiaStartMinute(plan.startMinute);
            setIndiaMinutes(plan.minutes);
            setIndiaOrder(plan.order);
            dispatch({ type: 'SET_SHARED_NOTICE', message: 'Loaded the saved plan and its original data snapshot.' });
          } else {
            if (city) setLoadedCityId(city.id);
            dispatch({ type: 'SHARED', plan, mode, day });
          }
        } else {
          const reason =
            !res.ok && res.error.status === 404
              ? 'Shared link missing or expired.'
              : 'Could not load this link. Check the connection and try again.';
          dispatch({ type: 'SET_SHARED_NOTICE', message: reason + ' Your local plan is unchanged.' });
        }
        setLoading(false);
      });
    else {
      if (location.pathname.startsWith('/p/'))
        dispatch({
          type: 'SET_SHARED_NOTICE',
          message: 'Invalid shared link. Your local plan is unchanged.',
        });
      setLoading(false);
    }
    async function sync() {
      const res = await api.getForecasts(signal);
      if (signal.aborted) return;
      if (res.ok) {
        try {
          if (!res.data.length || new Set(res.data.map((d) => d.date)).size !== res.data.length) throw Error();
          for (const d of res.data) {
            if (!validDay(d)) throw Error();
            if (d.kind !== 'forecast' || snapshots[d.date]?.kind === 'recorded') throw Error();
          }
          dispatch({ type: 'FORECASTS', days: res.data });
          dispatch({ type: 'SET_OFFLINE', offline: !res.data.some((d) => d.date >= istDate()) });
          return;
        } catch {
          /* retain validated snapshots */
        }
      }
      dispatch({ type: 'SET_OFFLINE', offline: true });
    }
    void sync();
    window.addEventListener('online', sync);
    window.addEventListener('focus', sync);
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void sync();
    }, 300000);
    return () => {
      controller.abort();
      window.removeEventListener('online', sync);
      window.removeEventListener('focus', sync);
      window.clearInterval(timer);
    };
  }, [dispatch]);

  useEffect(() => {
    if (recorded || state.offline || state.pinned?.date === state.plan.date) return;
    const c = new AbortController();
    void api.getAlerts(state.plan.groundId, day.date, c.signal).then((res) => {
      if (res.ok && !c.signal.aborted) dispatch({ type: 'SET_ALERTS', alerts: res.data });
    });
    return () => c.abort();
  }, [day, state.plan.groundId, state.offline, state.pinned?.date === state.plan.date, dispatch, recorded]);

  useEffect(() => {
    if (!loading && !state.pinned && !indiaPinned && location.pathname.startsWith('/p/')) {
      history.replaceState({}, '', '/');
    }
  }, [loading, state.pinned, indiaPinned]);

  const handleOpenGuide = useCallback(() => setGuideOpen(true), []);
  const handleCloseGuide = useCallback(() => setGuideOpen(false), []);
  const planRef = useRef(state.plan);
  planRef.current = state.plan;
  const handleOffline = useCallback(() => dispatch({ type: 'SET_OFFLINE', offline: true }), [dispatch]);
  const handleOpenDetails = useCallback(() => setShowDetails(true), []);
  const handleCompleteOnboarding = useCallback(
    (profile: CaptainProfile) => {
      setLoadedCityId(undefined);
      setIndiaPinned(undefined);
      setCaptain(profile);
      saveCaptainProfile(profile);
      setOnboardingMode(null);
      setIndiaLimitMessage(null);
      const city = findIndiaCity(profile.cityId) ?? INDIA_CITIES[0]!;
      if (city.id === 'bengaluru') {
        const max = 1440 - sessionMinutes(planRef.current);
        dispatch({ type: 'SET_START', startMinute: Math.min(profile.startMinute, max) });
      } else {
        setIndiaStartMinute(profile.startMinute);
        setIndiaVenueId(city.venues[0]!.id);
      }
    },
    [dispatch],
  );
  const handlePickCity = useCallback(
    (city: IndiaCity) => {
      const next: CaptainProfile = { ...captain, cityId: city.id, completed: true };
      setLoadedCityId(undefined);
      setIndiaPinned(undefined);
      setCaptain(next);
      saveCaptainProfile(next);
      setIndiaLimitMessage(null);
      if (city.id !== 'bengaluru') {
        setIndiaVenueId(city.venues[0]!.id);
        setIndiaStartMinute(isBengaluru ? planRef.current.startMinute : indiaStartMinute);
      }
    },
    [captain, isBengaluru, indiaStartMinute],
  );
  const handleDurationChange = useCallback(
    (targetMinutes: number) => {
      setIndiaLimitMessage(null);
      if (isBengaluru) {
        const scaled = scalePlanToDuration(planRef.current, targetMinutes);
        dispatch({ type: 'APPLY_PLAN', plan: scaled });
      } else {
        const base: Plan = {
          groundId: indiaVenueId || activeCity.venues[0]!.id,
          date: indiaDate || latestRecorded,
          startMinute: indiaStartMinute,
          order: indiaOrder,
          minutes: indiaMinutes,
        };
        const scaled = scalePlanToDuration(base, targetMinutes);
        setIndiaMinutes(scaled.minutes);
        setIndiaStartMinute(scaled.startMinute);
      }
    },
    [isBengaluru, dispatch, indiaVenueId, activeCity, indiaDate, indiaStartMinute, indiaMinutes, indiaOrder],
  );
  const handleDashboardStart = useCallback(
    (minute: number) => {
      setIndiaLimitMessage(null);
      if (isBengaluru) dispatch({ type: 'SET_START', startMinute: minute });
      else {
        const dur = indiaMinutes.warmup + indiaMinutes.batting + indiaMinutes.fielding + indiaMinutes.running;
        const snapped = Math.max(0, Math.min(1440, Math.round(minute / 5) * 5));
        if (snapped + dur > 1440) {
          setIndiaLimitMessage('That would run past midnight');
          setIndiaStartMinute(Math.max(0, 1440 - dur));
        } else {
          setIndiaStartMinute(snapped);
        }
      }
    },
    [isBengaluru, dispatch, indiaMinutes],
  );
  const handleActiveMinutes = useCallback(
    (activityId: ActivityId, minutes: number) => {
      if (isBengaluru) {
        dispatch({ type: 'SET_MINUTES', activityId, minutes });
        return;
      }
      const snapped = Math.max(0, Math.min(90, Math.round(minutes / 5) * 5));
      const nextMinutes = { ...indiaMinutes, [activityId]: snapped };
      const nextTotal =
        nextMinutes.warmup + nextMinutes.batting + nextMinutes.fielding + nextMinutes.running;
      if (indiaStartMinute + nextTotal > 1440) {
        setIndiaLimitMessage('That would run past midnight');
        return;
      }
      setIndiaLimitMessage(null);
      setIndiaMinutes(nextMinutes);
    },
    [isBengaluru, dispatch, indiaMinutes, indiaStartMinute],
  );
  const handleActiveOrder = useCallback(
    (order: ActivityId[]) => {
      if (isBengaluru) dispatch({ type: 'SET_ORDER', order });
      else setIndiaOrder(order);
    },
    [isBengaluru, dispatch],
  );
  const handleActiveApplyPlan = useCallback(
    (plan: Plan) => {
      if (isBengaluru) {
        dispatch({ type: 'APPLY_PLAN', plan });
      } else {
        setIndiaLimitMessage(null);
        setIndiaStartMinute(plan.startMinute);
        setIndiaMinutes(plan.minutes);
        setIndiaOrder(plan.order);
      }
    },
    [isBengaluru, dispatch],
  );
  const handleActiveReset = useCallback(() => {
    if (isBengaluru) {
      dispatch({ type: 'RESET' });
    } else {
      setIndiaPinned(undefined);
      const def = defaultPlan(indiaVenueId || activeCity.venues[0]!.id, indiaDate || latestRecorded);
      setIndiaLimitMessage(null);
      setIndiaMinutes(def.minutes);
      setIndiaOrder([...DEFAULT_ORDER]);
      setIndiaStartMinute(def.startMinute);
    }
  }, [isBengaluru, dispatch, indiaVenueId, activeCity, indiaDate]);
  const handleDashboardVenue = useCallback(
    (venueId: string) => {
      if (isBengaluru) dispatch({ type: 'SET_GROUND', groundId: venueId });
      else setIndiaVenueId(venueId);
    },
    [isBengaluru, dispatch],
  );
  const handleDashboardDate = useCallback(
    (date: string) => {
      if (isBengaluru) dispatch({ type: 'APPLY_PLAN', plan: { ...planRef.current, date } });
      else {
        setIndiaPinned(undefined);
        setIndiaDate(date);
      }
    },
    [isBengaluru, dispatch],
  );

  const cityDashboardData = useMemo(() => {
    const availableDates = isBengaluru
      ? Object.values(state.days).filter((d) => d.kind === 'forecast' && d.date >= today).map((d) => d.date).sort()
      : cityForecasts.cityId === activeCity.id ? cityForecasts.days.filter((d) => d.date >= today).map((d) => d.date) : [];
    const pin = indiaPinned?.cityId === activeCity.id ? indiaPinned : undefined;
    const activeDay = isBengaluru
      ? state.pinned ?? state.days[availableDates.includes(state.plan.date) ? state.plan.date : availableDates[0] ?? '']
      : pin?.day ?? cityForecasts.days.find((d) =>
        d.date === (availableDates.includes(indiaDate) ? indiaDate : availableDates[0]));
    const startMinute = isBengaluru ? state.plan.startMinute : indiaStartMinute;
    const selectedId = isBengaluru ? state.plan.groundId
      : activeCity.venues.some((v) => v.id === indiaVenueId) ? indiaVenueId : activeCity.venues[0]!.id;
    const activeVenueName = activeCity.venues.find((v) => v.id === selectedId)?.name ?? activeCity.name;
    const mode = isBengaluru ? state.mode : pin?.mode ?? 'hourly';
    const minutes = isBengaluru ? state.plan.minutes : indiaMinutes;

    const plan = activeDay ? {
      groundId: selectedId, date: activeDay.date, startMinute, minutes,
      order: isBengaluru ? state.plan.order : indiaOrder,
    } : null;
    const venueInputs = activeDay ? activeCity.venues.flatMap((v) => {
      const siteDay = activeDay.sites[v.id];
      if (!siteDay) return [];
      const w = siteDay.weather[Math.floor(startMinute / 60)];
      return [{
        id: v.id, name: v.name, setting: v.setting, series: seriesFor(v.id, activeDay),
        windKmh: w?.[4] ?? null, rainMm: w?.[3] ?? null, tempC: w?.[0] ?? null,
        humidityPct: w?.[1] ?? null, boundaryLayerM: w?.[6] ?? null,
      }];
    }) : [];
    const activeSeries = venueInputs.find((v) => v.id === selectedId)?.series;
    const result = plan ? evaluateCityVenues(venueInputs, plan, mode) : { ranked: [], current: undefined, safeCount: 0 };
    const activeSimulation = plan && activeSeries ? simulate(plan, activeSeries, mode) : null;
    const alert = plan && activeSeries
      ? buildVenueAlert(captain.name, activeCity.name, plan, mode, result.ranked, activeSeries) : null;
    const bestTime = plan && activeSeries ? findBestStartForVenue(plan, activeSeries, mode) : null;
    const hasCleanerTime = !!bestTime && bestTime.savingsUg >= 1 && bestTime.bestStartMinute !== startMinute;

    return {
      activeDay, availableDates, startMinute, activeVenueName, mode,
      date: activeDay?.date ?? today,
      durationMinutes: Object.values(minutes).reduce((sum, value) => sum + value, 0),
      activePlan: plan, activeSeries, activeSimulation, bestTime, hasCleanerTime,
      weather: activeDay?.sites[selectedId]?.weather[Math.floor(startMinute / 60)],
      ...result, alert,
    };
  }, [activeCity, isBengaluru, state.days, state.plan, state.pinned, state.mode, cityForecasts.days,
    cityForecasts.cityId, captain.name, today, indiaDate, indiaPinned, indiaVenueId, indiaStartMinute, indiaMinutes, indiaOrder]);

  useEffect(() => {
    const date = cityDashboardData.activeDay?.date;
    if (isBengaluru && !state.pinned && date && date !== state.plan.date) {
      dispatch({ type: 'APPLY_PLAN', plan: { ...planRef.current, date } });
    }
  }, [isBengaluru, state.pinned, state.plan.date, cityDashboardData.activeDay?.date, dispatch]);

  const loadCity = !cityDashboardData.activeDay && (isBengaluru ? !state.offline
    : !cityForecasts.error && (cityForecasts.loading || cityForecasts.cityId !== activeCity.id));
  const cityError = cityDashboardData.activeDay || loadCity ? null
    : isBengaluru ? 'No upcoming dates are available. Check the connection and try again.'
      : cityForecasts.error ?? 'No upcoming dates are available.';
  const windFromDeg = cityDashboardData.weather?.[5];
  const mapGround = isBengaluru && windFromDeg !== undefined
    ? { ...activeGround, map: { ...activeGround.map, windFromDeg } } : null;
  useEffect(() => setMapHighlight(null), [cityDashboardData.activePlan?.groundId, cityDashboardData.date]);
  const retryDates = () => {
    if (!isBengaluru) {
      setCityForecasts((prev) => ({ ...prev, retryNonce: prev.retryNonce + 1 }));
    } else {
      window.dispatchEvent(new Event('online'));
    }
  };

  if (loading)
    return (
      <main aria-busy="true" className="shared-load">
        <p role="status">Loading saved readings…</p>
        <div />
        <div />
      </main>
    );
  return (
    <div className="caw-app-root" data-slot="app-shell">
      <CursorEffects />
      <LightingProvider startMinute={cityDashboardData.startMinute}>
        <HazeStage windFromDeg={windFromDeg} />
        <div className="caw-foreground" ref={fgRef}>
          <Header
            ground={cityDashboardData.activeVenueName}
            date={cityDashboardData.date}
            time={istClock(cityDashboardData.startMinute)}
            mass={cityDashboardData.current ? formatUg(cityDashboardData.current.totalUg) : null}
            onReset={handleActiveReset}
            offline={state.offline}
            onOpenGuide={handleOpenGuide}
            onOpenDetails={handleOpenDetails}
          />
          <main className="caw-shell">
            {state.sharedNotice && (
              <p className="caw-shared-notice" role="status">
                {state.sharedNotice}
              </p>
            )}
            {isBengaluru && cityDashboardData.activeDay && state.alerts.length > 0 && <Alerts alerts={state.alerts} />}

            <div id="setup-rail" className="setup">
              <SafeGroundsDashboard
                captainName={captain.name}
                city={activeCity}
                date={cityDashboardData.date}
                loadingCity={loadCity}
                cityError={cityError}
                availableDates={cityDashboardData.availableDates}
                startMinute={cityDashboardData.startMinute}
                durationMinutes={cityDashboardData.durationMinutes}
                activePoints={cityDashboardData.activeSeries?.points ?? []}
                ranked={cityDashboardData.ranked}
                day={cityDashboardData.activeDay}
                mode={cityDashboardData.mode}
                bestTime={cityDashboardData.bestTime}
                safeCount={cityDashboardData.safeCount}
                current={cityDashboardData.current}
                alert={cityDashboardData.alert}
                limitMessage={isBengaluru ? state.limitMessage : indiaLimitMessage}
                tempC={cityDashboardData.weather?.[0]}
                trainingLineup={
                  cityDashboardData.activePlan &&
                  cityDashboardData.activeSeries &&
                  cityDashboardData.activeSimulation ? (
                    <ScheduleStudio
                      key={cityDashboardData.activePlan.groundId + cityDashboardData.date}
                      plan={cityDashboardData.activePlan}
                      series={cityDashboardData.activeSeries}
                      simulation={cityDashboardData.activeSimulation}
                      alreadyDefault={isBengaluru && alreadyDefault}
                      limitMessage={isBengaluru ? state.limitMessage : indiaLimitMessage}
                      onReset={handleActiveReset}
                      onMinutes={handleActiveMinutes}
                      onChangeOrder={handleActiveOrder}
                      onApplyPlan={handleActiveApplyPlan}
                    />
                  ) : null
                }
                onSelectVenue={handleDashboardVenue}
                onChangeStart={handleDashboardStart}
                onChangeDuration={handleDurationChange}
                onSelectDate={handleDashboardDate}
                onOpenCityDrawer={() => setCityDrawerOpen(true)}
                onOpenClockPicker={() => setOnboardingMode('time')}
                onEditProfile={() => setOnboardingMode('identity')}
                onRetryCity={retryDates}
              />
            </div>

            {cityDashboardData.bestTime && cityDashboardData.durationMinutes > 0 && (
              <section id="cleaner-hour" className="venue-best-time-card" data-slot="venue-best-time" aria-labelledby="cleaner-hour-title">
                <div className="vbt-copy">
                  <h2 id="cleaner-hour-title">Same training. Cleaner hour.</h2>
                  <strong>
                    {cityDashboardData.activeVenueName} · {istClock(cityDashboardData.hasCleanerTime
                      ? cityDashboardData.bestTime.bestStartMinute : cityDashboardData.startMinute)} IST
                  </strong>
                  <p>{cityDashboardData.hasCleanerTime
                    ? `About ${formatUg(cityDashboardData.bestTime.savingsUg)} µg less PM2.5 inhaled (${cityDashboardData.bestTime.savingsPct}% lower) with the same drills.`
                    : 'Your selected start is already among the lowest-exposure times for these drills.'}</p>
                </div>
                {cityDashboardData.hasCleanerTime && (
                  <button type="button" className="co-btn-primary vbt-apply-btn"
                    onClick={() => handleDashboardStart(cityDashboardData.bestTime!.bestStartMinute)}>
                    Jump to {istClock(cityDashboardData.bestTime.bestStartMinute)} IST
                  </button>
                )}
              </section>
            )}

            {cityDashboardData.activeDay && cityDashboardData.activeSimulation && cityDashboardData.activePlan && (
              <>
                <div id="evidence" className="details-toggle-bar">
                  <strong>Pitch evidence</strong>
                  <button type="button" className="co-btn-secondary" aria-expanded={showDetails}
                    aria-controls="pitch-evidence" onClick={() => setShowDetails((prev) => !prev)}>
                    {showDetails ? 'Hide evidence' : 'Show evidence'}
                  </button>
                </div>
                {showDetails && (
                  <div id="pitch-evidence" className="details-section">
                    <div className="caw-split-grid">
                      <EvidencePanel simulation={cityDashboardData.activeSimulation}
                        groundName={cityDashboardData.activeVenueName} highlightedNote={mapHighlight} />
                      {mapGround && <EnvironmentMap key={mapGround.id} ground={mapGround} onSelectSource={setMapHighlight} />}
                      <HowItsCalculated simulation={cityDashboardData.activeSimulation} />
                    </div>
                    {cityDashboardData.activeDay.kind === 'forecast' && (
                      <details>
                        <summary>Nearby monitor cross-check</summary>
                        <p>
                          In a held-out evaluation, the monitor model’s 80% ranges covered 80.7% of
                          2,709 readings. It abstained on all 2,050 ground pairs. The ground ranking above
                          uses the regional session-dose calculation, and this check indicates when
                          nearby monitors provide enough evidence for an hourly comparison.{' '}
                          <a href="https://github.com/GokulR-Codes/Clear-Over/blob/main/docs/EVIDENCE.md">Evaluation results</a>
                        </p>
                        <GroundComparisonPanel city={activeCity} venue={cityDashboardData.activePlan.groundId}
                          date={cityDashboardData.date} start={cityDashboardData.startMinute} />
                      </details>
                    )}
                  </div>
                )}
                <SaveShare
                  key={activeCity.id + ':' + cityDashboardData.date + ':' + cityDashboardData.activeDay.fetchedAt}
                  fetchedAt={cityDashboardData.activeDay.fetchedAt}
                  ground={{ name: cityDashboardData.activeVenueName }}
                  plan={cityDashboardData.activePlan}
                  mode={cityDashboardData.mode}
                  simulation={cityDashboardData.activeSimulation}
                  offline={isBengaluru && state.offline}
                  onOffline={handleOffline}
                />
              </>
            )}
          </main>
          <Footer />
        </div>
        <FirstRunGuide open={guideOpen} onClose={handleCloseGuide} />
        <IndiaLocationDrawer
          open={cityDrawerOpen}
          selectedCityId={activeCity.id}
          onSelect={handlePickCity}
          onClose={() => setCityDrawerOpen(false)}
        />
        {!introActive && onboardingMode && (
          <CaptainOnboarding
            initialProfile={{
              ...captain,
              cityId: activeCity.id,
              startMinute: cityDashboardData.startMinute,
            }}
            initialStep={onboardingMode}
            onComplete={handleCompleteOnboarding}
          />
        )}
      </LightingProvider>
    </div>
  );
}
