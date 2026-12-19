import { grounds, istDate, istStamp, latestRecorded, seriesFor, snapshots, type Day } from '@cleanair/forecast';
import { findIndiaCity, INDIA_CITIES, type IndiaCity } from '@cleanair/contracts/india';
import { DataPicker, CaptainBrief, Matchup, ModelCheck, Weather } from '../Planning/Planning';
import { Component, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { DEFAULT_ORDER, DEFAULT_START_MINUTE } from '@cleanair/contracts/constants';
import { api } from '../../lib/api';
import {
  buildVenueAlert,
  compareWindows,
  defaultPlan,
  evaluateCityVenues,
  findBestStartForVenue,
  scalePlanToDuration,
  sessionMinutes,
  simulate,
  valueAt,
} from '../../lib/engineAdapter';
import type { ActivityId, ConcentrationSeries, Plan } from '@cleanair/contracts';
import type { DateOptionMeta } from '../SafeGroundsDashboard/SafeGroundsDashboard';
import { formatUg, istClock } from '../../lib/format';
import { useAppStore, validDay, LOCAL_PLAN } from '../../state/store';
import { Alerts } from '../Alerts/Alerts';
import {
  CaptainOnboarding,
  loadCaptainProfile,
  saveCaptainProfile,
  type CaptainProfile,
} from '../CaptainOnboarding/CaptainOnboarding';
import { CompareWindows } from '../CompareWindows/CompareWindows';
import { CursorEffects } from '../CursorEffects/CursorEffects';
import { EnvironmentMap } from '../EnvironmentMap/EnvironmentMap';
import { EvidencePanel } from '../EvidencePanel/EvidencePanel';
import { FirstRunGuide } from '../FirstRunGuide/FirstRunGuide';
import { Footer } from '../Footer/Footer';
import { Header } from '../Header/Header';
import { HazeStage } from '../HazeStage/HazeStage';
import { HowItsCalculated } from '../HowItsCalculated/HowItsCalculated';
import { IndiaLocationDrawer } from '../IndiaLocationDrawer/IndiaLocationDrawer';
import { StadiumArtwork } from '../StadiumArtwork/StadiumArtwork';
import { RecordedRiseReplay, commentary } from '../RecordedRiseReplay/RecordedRiseReplay';
import { SafeGroundsDashboard } from '../SafeGroundsDashboard/SafeGroundsDashboard';
import { LightingProvider } from '../TimeOfDayLighting';
import { IntroActive } from '../OpeningSequence/OpeningSequence';
import { ModeToggle } from '../ModeToggle/ModeToggle';
import { SaveShare } from '../SaveShare/SaveShare';
import { ScheduleStudio } from '../ScheduleStudio/ScheduleStudio';
import { UncertaintyBand } from '../UncertaintyBand/UncertaintyBand';
import './AppShell.css';

function buildForecastSeries(venueId: string, day: Day): ConcentrationSeries | null {
  const site = day.sites[venueId];
  if (!site) return null;
  return {
    groundId: venueId,
    date: day.date,
    points: site.pm25.map((pm25, h) => ({ minute: h * 60, pm25 })),
    evidence: {
      sourceKind: 'cams',
      source: 'CAMS Global via Open-Meteo · regional PM2.5 forecast',
      quality: 'unknown',
      stationName: null,
      stationDistanceKm: null,
      observedAt: null,
      fetchedAt: istStamp(day.fetchedAt),
      version: Date.parse(day.fetchedAt),
      missing: ['No on-site PM2.5 monitor', 'Local traffic and smoke may differ from regional grid'],
      notes: [
        'CAMS Global via Open-Meteo · grid ' +
          (site.grid ? site.grid.map((x) => x.toFixed(2)).join(', ') : 'regional') +
          '. Nearby grounds may share a forecast cell.',
      ],
    },
  };
}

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

function useSettledBelowFold(plan: Plan, series: ConcentrationSeries) {
  const [settled, setSettled] = useState({ plan, series });
  const latest = useRef({ plan, series });
  latest.current = { plan, series };
  const lastStartTick = useRef(0);
  const timer = useRef<number>();
  const startDelta = Math.abs(plan.startMinute - settled.plan.startMinute);
  const immediate =
    plan.groundId !== settled.plan.groundId ||
    plan.date !== settled.plan.date ||
    plan.order !== settled.plan.order ||
    plan.minutes !== settled.plan.minutes ||
    series !== settled.series ||
    startDelta === 0 ||
    startDelta > 15;

  useEffect(() => {
    window.clearTimeout(timer.current);
    const now = performance.now();
    if (immediate || now - lastStartTick.current > 220) {
      if (startDelta > 0 && startDelta <= 15) lastStartTick.current = now;
      else if (immediate && startDelta !== 0) lastStartTick.current = 0;
      setSettled((prev) =>
        prev.plan === plan && prev.series === series ? prev : { plan, series },
      );
      return;
    }
    lastStartTick.current = now;
    timer.current = window.setTimeout(() => {
      lastStartTick.current = 0;
      setSettled({ plan, series });
    }, 160);
    return () => window.clearTimeout(timer.current);
  }, [plan, series, immediate, startDelta]);

  useEffect(() => {
    const flush = (e: Event) => {
      if (e.type === 'pointerup' || e.type === 'pointercancel' || (e.target instanceof Element && e.target.id === 'start-time-range')) {
        window.clearTimeout(timer.current);
        lastStartTick.current = 0;
        const cur = latest.current;
        setSettled((prev) =>
          prev.plan === cur.plan && prev.series === cur.series ? prev : cur,
        );
      }
    };
    window.addEventListener('pointerup', flush, { passive: true });
    window.addEventListener('pointercancel', flush, { passive: true });
    document.addEventListener('focusout', flush, true);
    return () => {
      window.removeEventListener('pointerup', flush);
      window.removeEventListener('pointercancel', flush);
      document.removeEventListener('focusout', flush, true);
    };
  }, []);

  return immediate ? { plan, series } : settled;
}

export function AppShell() {
  const introActive = useContext(IntroActive);
  const { state, dispatch } = useAppStore();
  const [guideOpen, setGuideOpen] = useState(false);
  const [loading, setLoading] = useState(() => location.pathname.startsWith('/p/'));
  const [replay, setReplay] = useState<{ plan: typeof state.plan; version: number }>();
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
  const [indiaDate, setIndiaDate] = useState<string>('');
  const [indiaVenueId, setIndiaVenueId] = useState<string>('');
  const [indiaStartMinute, setIndiaStartMinute] = useState<number>(() => loadCaptainProfile().startMinute || 840);
  const [indiaMinutes, setIndiaMinutes] = useState<Plan['minutes']>(() => defaultPlan('st-johns', latestRecorded).minutes);
  const [indiaOrder, setIndiaOrder] = useState<ActivityId[]>(() => [...DEFAULT_ORDER]);
  const [indiaLimitMessage, setIndiaLimitMessage] = useState<string | null>(null);
  const fgRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    fgRef.current?.toggleAttribute('inert', onboardingMode !== null || cityDrawerOpen);
  }, [onboardingMode, cityDrawerOpen]);
  const day = state.pinned ?? state.days[state.plan.date]!;
  const site = day.sites[state.plan.groundId]!;
  const weather = site.weather[Math.floor(state.plan.startMinute / 60)]!;
  const recorded = day.kind === 'recorded';

  const activeCity: IndiaCity = useMemo(
    () => findIndiaCity(captain.cityId) ?? INDIA_CITIES[0]!,
    [captain.cityId],
  );
  const isBengaluru = activeCity.id === 'bengaluru';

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
      if (res.ok && res.data.days.length > 0) {
        const days = res.data.days;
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
          error: res.ok ? 'Empty forecast returned.' : res.error.message,
          retryNonce: prev.retryNonce,
        }));
      }
    });
    return () => c.abort();
  }, [activeCity, isBengaluru, cityForecasts.retryNonce]);

  const activeGround = useMemo(
    () => state.grounds.find((g) => g.id === state.plan.groundId) ?? state.grounds[0]!,
    [state.grounds, state.plan.groundId],
  );

  const { plan: deferredPlan, series: deferredSeries } = useSettledBelowFold(state.plan, state.series);

  const simulation = useMemo(
    () => simulate(state.plan, state.series, state.mode),
    [state.plan, state.series, state.mode],
  );
  const deferredQuick = useMemo(
    () => simulate(deferredPlan, deferredSeries, 'quick'),
    [deferredPlan, deferredSeries],
  );
  const deferredHourly = useMemo(
    () => simulate(deferredPlan, deferredSeries, 'hourly'),
    [deferredPlan, deferredSeries],
  );
  const deferredSimulation = state.mode === 'quick' ? deferredQuick : deferredHourly;

  const comparePlan = useMemo(
    () => ({ ...state.plan, startMinute: 0 }),
    [state.plan.groundId, state.plan.date, state.plan.minutes, state.plan.order],
  );
  const compare = useMemo(
    () => compareWindows(comparePlan, state.series, state.mode),
    [comparePlan, state.series, state.mode],
  );

  const totalMinutes = sessionMinutes(state.plan);
  const alreadyDefault = useMemo(() => {
    const p = state.plan;
    return (
      p.groundId === grounds[0]!.id &&
      p.date === latestRecorded &&
      p.startMinute === DEFAULT_START_MINUTE &&
      state.mode === 'quick' &&
      p.minutes.warmup === 15 &&
      p.minutes.batting === 45 &&
      p.minutes.fielding === 30 &&
      p.minutes.running === 30 &&
      p.order.every((id, i) => id === DEFAULT_ORDER[i])
    );
  }, [state.plan, state.mode]);

  useEffect(() => setMapHighlight(null), [state.plan.groundId, state.plan.date]);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const id = window.location.pathname.match(/^\/p\/([^/]+)$/)?.[1];
    if (id)
      void api.getPlan(id, signal).then((res) => {
        if (signal.aborted) return;
        if (res.ok && res.data?.day && res.data.plan) {
          dispatch({ type: 'SHARED', plan: res.data.plan, mode: res.data.mode, day: res.data.day });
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
          if (res.data.length !== 3 || new Set(res.data.map((d) => d.date)).size !== 3) throw Error();
          for (const d of res.data) {
            if (!validDay(d)) throw Error();
            if (d.kind !== 'forecast' || snapshots[d.date]?.kind === 'recorded') throw Error();
          }
          dispatch({ type: 'FORECASTS', days: res.data });
          dispatch({ type: 'SET_OFFLINE', offline: false });
          return;
        } catch {
          /* retain validated snapshots */
        }
      }
      dispatch({ type: 'SET_OFFLINE', offline: true });
    }
    void sync();
    window.addEventListener('online', sync);
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void sync();
    }, 300000);
    return () => {
      controller.abort();
      window.removeEventListener('online', sync);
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
    if (!loading && !state.pinned && location.pathname.startsWith('/p/')) history.replaceState({}, '', '/');
  }, [loading, state.pinned]);
  useEffect(() => {
    if (loading || !window.IntersectionObserver) return;
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries)
        if (entry.isIntersecting) {
          entry.target.classList.add('revealed');
          observer.unobserve(entry.target);
        }
    });
    document.querySelectorAll('#evidence h2').forEach((h) => observer.observe(h));
    return () => observer.disconnect();
  }, [loading, day]);

  const handleShowSpike = useCallback(() => {
    const plan = { ...defaultPlan('st-johns', '2026-11-08'), startMinute: 1080 };
    dispatch({ type: 'APPLY_PLAN', plan, mode: 'hourly' });
    setReplay((prev) => ({ plan, version: (prev?.version ?? 0) + 1 }));
  }, [dispatch]);
  const autoPlay = !!replay && JSON.stringify(replay.plan) === JSON.stringify(state.plan);
  useEffect(() => {
    if (replay && !autoPlay) setReplay(undefined);
  }, [replay, autoPlay]);
  const clock = istClock(state.plan.startMinute);
  const mass = formatUg(simulation.totalUg);
  const windFromDeg = weather[5]!;
  const mapGround = useMemo(
    () => ({ ...activeGround, map: { ...activeGround.map, windFromDeg } }),
    [activeGround, windFromDeg],
  );
  const hourlyRows = useMemo(
    () =>
      deferredSeries.points.map((p) => (
        <tr key={p.minute}>
          <td>{istClock(p.minute)}</td>
          <td>{p.pm25}</td>
        </tr>
      )),
    [deferredSeries.points],
  );
  const changeTime = useCallback(
    (startMinute: number) => dispatch({ type: 'SET_START', startMinute }),
    [dispatch],
  );
  const handleReset = useCallback(() => dispatch({ type: 'RESET' }), [dispatch]);
  const handleOpenGuide = useCallback(() => setGuideOpen(true), []);
  const handleCloseGuide = useCallback(() => setGuideOpen(false), []);
  const handleSetMode = useCallback((mode: 'quick' | 'hourly') => dispatch({ type: 'SET_MODE', mode }), [dispatch]);
  const handleMinutes = useCallback(
    (activityId: keyof typeof state.plan.minutes, minutes: number) =>
      dispatch({ type: 'SET_MINUTES', activityId, minutes }),
    [dispatch],
  );
  const handleChangeOrder = useCallback(
    (order: typeof state.plan.order) => dispatch({ type: 'SET_ORDER', order }),
    [dispatch],
  );
  const handleApplyPlan = useCallback((plan: typeof state.plan) => dispatch({ type: 'APPLY_PLAN', plan }), [dispatch]);
  const handleSelectGround = useCallback((groundId: string) => dispatch({ type: 'SET_GROUND', groundId }), [dispatch]);
  const planRef = useRef(state.plan);
  planRef.current = state.plan;
  const handleSelectDate = useCallback(
    (date: string) => dispatch({ type: 'APPLY_PLAN', plan: { ...planRef.current, date } }),
    [dispatch],
  );
  const handleOffline = useCallback(() => dispatch({ type: 'SET_OFFLINE', offline: true }), [dispatch]);
  const handleOpenDetails = useCallback(() => setShowDetails(true), []);
  const handleCompleteOnboarding = useCallback(
    (profile: CaptainProfile) => {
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
      else setIndiaDate(date);
    },
    [isBengaluru, dispatch],
  );

  const cityDashboardData = useMemo(() => {
    if (isBengaluru) {
      const venueInputs = activeCity.venues
        .map((v) => {
          const siteDay = day.sites[v.id];
          if (!siteDay) return null;
          const h = Math.min(24, Math.floor(state.plan.startMinute / 60));
          const w = siteDay.weather[h];
          return {
            id: v.id,
            name: v.name,
            setting: v.setting,
            series: seriesFor(v.id, day),
            windKmh: w ? w[4] : null,
            rainMm: w ? w[3] : null,
            tempC: w ? w[0] : null,
            humidityPct: w ? w[1] : null,
            boundaryLayerM: w ? w[6] : null,
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null);
      const result = evaluateCityVenues(venueInputs, state.plan, state.mode);
      const alert = buildVenueAlert(
        captain.name,
        activeCity.name,
        state.plan,
        state.mode,
        result.ranked,
        state.series,
      );
      const activeHour = Math.min(24, Math.floor(state.plan.startMinute / 60));
      const activeWeather = site.weather[activeHour];
      const availableDates: DateOptionMeta[] = Object.values(state.days)
        .map((d) => ({ date: d.date, kind: d.kind }))
        .sort((a, b) => a.date.localeCompare(b.date));
      const bestTime = findBestStartForVenue(state.plan, state.series, state.mode);
      return {
        date: day.date,
        availableDates,
        sourceLabel: recorded ? 'CPCB / KSPCB Recorded' : 'Live/Cached Open-Meteo CAMS',
        startMinute: state.plan.startMinute,
        durationMinutes: totalMinutes,
        activePoints: state.series.points,
        tempC: activeWeather ? activeWeather[0] : null,
        activePlan: state.plan,
        activeSeries: state.series,
        activeSimulation: simulation,
        activeCompare: compare,
        bestTime,
        activeVenueName: activeGround.name,
        alreadyDefault,
        ...result,
        alert,
      };
    }

    const activeIndiaDay = cityForecasts.days.find((d) => d.date === indiaDate) ?? cityForecasts.days[0];
    if (!activeIndiaDay) {
      return {
        date: indiaDate || istDate(),
        availableDates: [] as DateOptionMeta[],
        sourceLabel: 'Live Open-Meteo CAMS',
        startMinute: indiaStartMinute,
        durationMinutes:
          indiaMinutes.warmup + indiaMinutes.batting + indiaMinutes.fielding + indiaMinutes.running,
        activePoints: [],
        tempC: null,
        activePlan: null,
        activeSeries: null,
        activeSimulation: null,
        activeCompare: null,
        bestTime: null,
        activeVenueName: activeCity.venues[0]?.name ?? activeCity.name,
        alreadyDefault: true,
        ranked: [],
        safeCount: 0,
        current: undefined,
        best: undefined,
        alert: null,
      };
    }

    const selectedId = activeCity.venues.some((v) => v.id === indiaVenueId)
      ? indiaVenueId
      : activeCity.venues[0]!.id;
    const plan: Plan = {
      groundId: selectedId,
      date: activeIndiaDay.date,
      startMinute: indiaStartMinute,
      order: indiaOrder,
      minutes: indiaMinutes,
    };
    const venueInputs = activeCity.venues
      .map((v) => {
        const s = buildForecastSeries(v.id, activeIndiaDay);
        const siteDay = activeIndiaDay.sites[v.id];
        if (!s || !siteDay) return null;
        const h = Math.min(24, Math.floor(plan.startMinute / 60));
        const w = siteDay.weather[h];
        return {
          id: v.id,
          name: v.name,
          setting: v.setting,
          series: s,
          windKmh: w ? w[4] : null,
          rainMm: w ? w[3] : null,
          tempC: w ? w[0] : null,
          humidityPct: w ? w[1] : null,
          boundaryLayerM: w ? w[6] : null,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
    const activeSeries =
      venueInputs.find((v) => v.id === selectedId)?.series ?? venueInputs[0]?.series ?? null;
    const result = evaluateCityVenues(venueInputs, plan, state.mode);
    const alert = activeSeries
      ? buildVenueAlert(captain.name, activeCity.name, plan, state.mode, result.ranked, activeSeries)
      : null;
    const activeSimulation = activeSeries ? simulate(plan, activeSeries, state.mode) : null;
    const activeCompare = activeSeries
      ? compareWindows({ ...plan, startMinute: 0 }, activeSeries, state.mode)
      : null;
    const bestTime = activeSeries ? findBestStartForVenue(plan, activeSeries, state.mode) : null;
    const activeSiteDay = activeIndiaDay.sites[selectedId];
    const activeWeather = activeSiteDay?.weather[Math.min(24, Math.floor(plan.startMinute / 60))];
    const activeVenueName = activeCity.venues.find((v) => v.id === selectedId)?.name ?? activeCity.name;
    const indiaDefault =
      plan.startMinute === DEFAULT_START_MINUTE &&
      plan.minutes.warmup === 15 &&
      plan.minutes.batting === 45 &&
      plan.minutes.fielding === 30 &&
      plan.minutes.running === 30 &&
      plan.order.every((id, idx) => id === DEFAULT_ORDER[idx]);
    return {
      date: activeIndiaDay.date,
      availableDates: cityForecasts.days.map((d) => ({ date: d.date, kind: 'forecast' as const })),
      sourceLabel: `Live Open-Meteo CAMS · fetched ${istStamp(activeIndiaDay.fetchedAt).slice(11, 16)} IST`,
      startMinute: plan.startMinute,
      durationMinutes: plan.minutes.warmup + plan.minutes.batting + plan.minutes.fielding + plan.minutes.running,
      activePoints: activeSeries?.points ?? [],
      tempC: activeWeather ? activeWeather[0] : null,
      activePlan: plan,
      activeSeries,
      activeSimulation,
      activeCompare,
      bestTime,
      activeVenueName,
      alreadyDefault: indiaDefault,
      ...result,
      alert,
    };
  }, [
    isBengaluru,
    activeCity,
    activeGround.name,
    day,
    state.plan,
    state.mode,
    state.days,
    state.series,
    recorded,
    site,
    totalMinutes,
    simulation,
    compare,
    alreadyDefault,
    captain.name,
    cityForecasts.days,
    indiaDate,
    indiaVenueId,
    indiaStartMinute,
    indiaMinutes,
    indiaOrder,
  ]);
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
        <HazeStage windFromDeg={weather[5]} />
        <div className="caw-foreground" ref={fgRef}>
          <Header
            ground={isBengaluru ? activeGround.name : (cityDashboardData.current?.name ?? activeCity.name)}
            date={cityDashboardData.date}
            time={istClock(cityDashboardData.startMinute)}
            mass={formatUg(cityDashboardData.current?.totalUg ?? simulation.totalUg)}
            onReset={handleReset}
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
            {isBengaluru && state.alerts.length > 0 && <Alerts alerts={state.alerts} />}

            <div id="setup-rail" className="setup">
              <SafeGroundsDashboard
                captainName={captain.name}
                city={activeCity}
                date={cityDashboardData.date}
                sourceLabel={cityDashboardData.sourceLabel}
                loadingCity={!isBengaluru && cityForecasts.loading}
                cityError={!isBengaluru ? cityForecasts.error : null}
                availableDates={cityDashboardData.availableDates}
                startMinute={cityDashboardData.startMinute}
                durationMinutes={cityDashboardData.durationMinutes}
                activePoints={cityDashboardData.activePoints}
                ranked={cityDashboardData.ranked}
                safeCount={cityDashboardData.safeCount}
                current={cityDashboardData.current}
                alert={cityDashboardData.alert}
                limitMessage={isBengaluru ? state.limitMessage : indiaLimitMessage}
                tempC={cityDashboardData.tempC}
                trainingLineup={
                  cityDashboardData.activePlan &&
                  cityDashboardData.activeSeries &&
                  cityDashboardData.activeSimulation ? (
                    <ScheduleStudio
                      key={cityDashboardData.activePlan.groundId + cityDashboardData.date}
                      plan={cityDashboardData.activePlan}
                      series={cityDashboardData.activeSeries}
                      simulation={cityDashboardData.activeSimulation}
                      alreadyDefault={cityDashboardData.alreadyDefault}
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
                onRetryCity={() =>
                  setCityForecasts((prev) => ({ ...prev, retryNonce: prev.retryNonce + 1 }))
                }
                onSwitchToBengaluru={() => handlePickCity(INDIA_CITIES[0]!)}
              />
            </div>

            {cityDashboardData.activeSimulation && cityDashboardData.activeCompare && (
              <section id="cleaner-hour" className="setup cleaner-hour-section" aria-label="Same training, cleaner hour">
                <div className="hero">
                  <div className="hero-copy">
                    <h1>
                      Same training. <b>Cleaner hour.</b>
                    </h1>
                    <div
                      className="numbers"
                      role="group"
                      aria-label={
                        istClock(cityDashboardData.startMinute) +
                        ' IST, ' +
                        formatUg(cityDashboardData.activeSimulation.totalUg) +
                        ' micrograms estimated PM2.5 inhalation'
                      }
                    >
                      <div>
                        <span>Start time · {cityDashboardData.activeVenueName}</span>
                        <strong data-start-clock data-testid="start-time-readout">
                          {istClock(cityDashboardData.startMinute)} <small>IST</small>
                        </strong>
                        <span>
                          {cityDashboardData.durationMinutes} min · {state.mode === 'quick' ? 'Quick' : 'Hourly'}
                        </span>
                      </div>
                      <div>
                        <span>Estimated PM2.5 inhaled</span>
                        <strong data-testid="kpi-total-ug">
                          {formatUg(cityDashboardData.activeSimulation.totalUg)} <small>µg</small>
                        </strong>
                        <span>
                          {isBengaluru && recorded ? 'Monitor proxy' : 'Regional forecast'} · estimate
                        </span>
                      </div>
                    </div>
                    <ModeToggle mode={state.mode} onChange={handleSetMode} />
                  </div>
                  <StadiumArtwork />
                </div>

                {cityDashboardData.bestTime && (
                  <div
                    className="venue-best-time-card"
                    data-slot="venue-best-time"
                    aria-label="Cleanest practice window for selected ground"
                  >
                    <div className="vbt-copy">
                      <span className="co-eyebrow">Best time without changing venues · {cityDashboardData.activeVenueName}</span>
                      {cityDashboardData.bestTime.savingsUg >= 1 &&
                      cityDashboardData.bestTime.bestStartMinute !== cityDashboardData.startMinute ? (
                        <>
                          <strong>
                            {istClock(cityDashboardData.bestTime.bestStartMinute)} IST is cleaner at{' '}
                            {cityDashboardData.activeVenueName} today
                          </strong>
                          <p>
                            Keeping the exact same venue and drills but starting at{' '}
                            <b>{istClock(cityDashboardData.bestTime.bestStartMinute)} IST</b> lowers inhaled dust to{' '}
                            <b>{formatUg(cityDashboardData.bestTime.bestTotalUg)} µg</b> (
                            {cityDashboardData.bestTime.bestRiskPct}% risk · Score{' '}
                            {cityDashboardData.bestTime.bestScore}/100) — saving{' '}
                            <b>
                              {formatUg(cityDashboardData.bestTime.savingsUg)} µg (
                              {cityDashboardData.bestTime.savingsPct}% less pollution)
                            </b>{' '}
                            vs {istClock(cityDashboardData.startMinute)} IST.
                          </p>
                        </>
                      ) : (
                        <>
                          <strong>
                            {istClock(cityDashboardData.startMinute)} IST is already the cleanest slot at{' '}
                            {cityDashboardData.activeVenueName}
                          </strong>
                          <p>
                            Staying on this ground right now keeps dose near its lowest daily window (~
                            <b>{formatUg(cityDashboardData.bestTime.currentTotalUg)} µg</b> · Score{' '}
                            {cityDashboardData.bestTime.bestScore}/100).
                          </p>
                        </>
                      )}
                    </div>
                    {cityDashboardData.bestTime.savingsUg >= 1 &&
                      cityDashboardData.bestTime.bestStartMinute !== cityDashboardData.startMinute && (
                        <button
                          type="button"
                          className="co-btn-primary vbt-apply-btn"
                          onClick={() => handleDashboardStart(cityDashboardData.bestTime!.bestStartMinute)}
                        >
                          Switch to {istClock(cityDashboardData.bestTime.bestStartMinute)} IST at this ground →
                        </button>
                      )}
                  </div>
                )}

                <CompareWindows
                  compare={cityDashboardData.activeCompare}
                  mass={cityDashboardData.activeSimulation.totalUg}
                  selectedStartMinute={cityDashboardData.startMinute}
                  empty={!cityDashboardData.durationMinutes}
                  onSelectStart={handleDashboardStart}
                />
              </section>
            )}

            <div className="details-toggle-bar">
              <div>
                <strong>Detailed replay, science evidence &amp; share ticket</strong>
                <small>
                  {isBengaluru
                    ? 'Recorded rise replay, LightGBM accuracy check, surrounding pollution map & PNG share ticket.'
                    : 'Bengaluru recorded archive tools (Quick vs Hourly replay, LightGBM check & evidence tables).'}
                </small>
              </div>
              <button
                type="button"
                className="co-btn-secondary"
                aria-expanded={showDetails}
                onClick={() => setShowDetails((prev) => !prev)}
              >
                {showDetails ? 'Hide details ▲' : 'Show details ▼'}
              </button>
            </div>

            {showDetails && (
              <div className="details-section">
                <section className="setup" aria-label="Bengaluru detailed setup">
                  <DataPicker
                    groundsList={state.grounds}
                    days={state.days}
                    day={day}
                    groundId={state.plan.groundId}
                    date={state.plan.date}
                    evidence={state.series.evidence}
                    onSelectGround={handleSelectGround}
                    onSelectDate={handleSelectDate}
                  />
                </section>
                <CaptainBrief simulation={deferredSimulation} offline={state.offline || !!state.pinned}>
                  {deferredSimulation.totalMinutes > 0 && (
                    <p className="method-note">
                      {commentary(
                        valueAt(deferredSeries, deferredSimulation.startMinute),
                        valueAt(deferredSeries, deferredSimulation.endMinute),
                        deferredQuick.totalUg,
                        deferredHourly.totalUg,
                      )}{' '}
                      Quick gives {formatUg(deferredQuick.totalUg)} µg and hour by hour gives{' '}
                      {formatUg(deferredHourly.totalUg)} µg.
                      {recorded && ' The readings do not establish a cause.'}
                    </p>
                  )}
                  <div className="replay-action">
                    <button className="co-btn-primary" onClick={handleShowSpike}>
                      Replay a recorded rise
                    </button>
                    <small>Loads St. John’s · 8 Nov 2026 · 18:00 IST · default 120 min</small>
                  </div>
                </CaptainBrief>
                <RecordedRiseReplay
                  key={day.date + ':' + day.fetchedAt + ':' + (replay?.version ?? 0)}
                  quick={deferredQuick}
                  hourly={deferredHourly}
                  series={deferredSeries}
                  autoPlay={autoPlay}
                />
                <Matchup key={day.date} day={day} simulation={deferredHourly} />
                <div id="evidence">
                  <h2>Pitch report</h2>
                  <div className="caw-split-grid">
                    <EvidencePanel evidence={deferredSeries.evidence} highlightedNote={mapHighlight} />
                    <EnvironmentMap
                      key={activeGround.id}
                      ground={mapGround}
                      onSelectSource={setMapHighlight}
                    />
                    <Weather
                      groundId={deferredPlan.groundId}
                      weather={weather}
                      hour={Math.floor(deferredPlan.startMinute / 60)}
                    />
                    <ModelCheck day={day} simulation={deferredHourly} />
                    <UncertaintyBand hourlySimulation={deferredHourly} />
                    <HowItsCalculated simulation={deferredSimulation} />
                  </div>
                  <details>
                    <summary>Hourly PM2.5 profile · {day.date}</summary>
                    <div className="table-scroll" tabIndex={0}>
                      <table>
                        <caption>Practice start rail data</caption>
                        <thead>
                          <tr>
                            <th>IST</th>
                            <th>PM2.5 (µg/m³)</th>
                          </tr>
                        </thead>
                        <tbody>{hourlyRows}</tbody>
                      </table>
                    </div>
                  </details>
                </div>
                <SaveShare
                  key={day.date + ':' + day.fetchedAt}
                  fetchedAt={day.fetchedAt}
                  ground={activeGround}
                  plan={deferredPlan}
                  mode={state.mode}
                  simulation={deferredSimulation}
                  offline={state.offline}
                  onOffline={handleOffline}
                />
              </div>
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
