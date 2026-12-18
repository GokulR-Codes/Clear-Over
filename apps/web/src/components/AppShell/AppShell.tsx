import { grounds, latestRecorded, rise, snapshots, seriesFor } from '@cleanair/forecast';
import { DataPicker, CaptainBrief, Matchup, ModelCheck, Weather } from '../Planning/Planning';
import { Component, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { DEFAULT_ORDER, DEFAULT_START_MINUTE } from '@cleanair/contracts';
import { api } from '../../lib/api';
import { compareWindows, formatClock, simulate } from '../../lib/engineAdapter';
import { formatUg } from '../../lib/format';
import { useAppStore } from '../../state/store';
import { Alerts } from '../Alerts/Alerts';
import { ClearingLoader } from '../ClearingLoader/ClearingLoader';
import { CompareWindows } from '../CompareWindows/CompareWindows';
import { CursorEffects } from '../CursorEffects/CursorEffects';
import { EnvironmentMap } from '../EnvironmentMap/EnvironmentMap';
import { EvidencePanel } from '../EvidencePanel/EvidencePanel';
import { ExposureByActivity } from '../ExposureByActivity/ExposureByActivity';
import { ExposureTimeline } from '../ExposureTimeline/ExposureTimeline';
import { FirstRunGuide } from '../FirstRunGuide/FirstRunGuide';
import { Footer } from '../Footer/Footer';
import { GroundSelector } from '../GroundSelector/GroundSelector';
import { HazeStage } from '../HazeStage/HazeStage';
import { Header } from '../Header/Header';
import { HowItsCalculated } from '../HowItsCalculated/HowItsCalculated';
import { KpiRow } from '../KpiRow/KpiRow';
import { MarqueeTicker } from '../MarqueeTicker/MarqueeTicker';
import { ModeToggle } from '../ModeToggle/ModeToggle';
import { SaveShare } from '../SaveShare/SaveShare';
import { ScheduleStudio } from '../ScheduleStudio/ScheduleStudio';
import { StartTimeControl } from '../StartTimeControl/StartTimeControl';
import { TrainingEditor } from '../TrainingEditor/TrainingEditor';
import { UncertaintyBand } from '../UncertaintyBand/UncertaintyBand';
import './AppShell.css';

const GUIDE_STORAGE_KEY = 'caw_guide_dismissed_v1';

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
              this.setState({ hasError: false });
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
  const { state, dispatch } = useAppStore();
  const [guideOpen, setGuideOpen] = useState(() => {
    try {
      if (window.location.pathname.startsWith('/p/')) return false;
      return window.localStorage.getItem(GUIDE_STORAGE_KEY) !== '1';
    } catch {
      return false;
    }
  });
  const [mapHighlight, setMapHighlight] = useState<string | null>(null);
  const day = state.days[state.plan.date]!;
  const site = day.sites[state.plan.groundId]!;
  const weather = site.weather[Math.floor(state.plan.startMinute / 60)]!;
  const recorded = day.kind === 'recorded';
  const railRef = useRef<HTMLDivElement>(null);

  const activeGround = useMemo(
    () => state.grounds.find((g) => g.id === state.plan.groundId) ?? state.grounds[0]!,
    [state.grounds, state.plan.groundId],
  );

  const simulation = useMemo(
    () => simulate(state.plan, state.series, state.mode),
    [state.plan, state.series, state.mode],
  );
  const hourlySimulation = useMemo(
    () => simulate(state.plan, state.series, 'hourly'),
    [state.plan, state.series],
  );
  const deferredHourly = useDeferredValue(hourlySimulation);
  const compare = useMemo(
    () => compareWindows(state.plan, state.series, state.mode),
    [state.plan, state.series, state.mode],
  );

  const totalMinutes =
    state.plan.minutes.warmup +
    state.plan.minutes.batting +
    state.plan.minutes.fielding +
    state.plan.minutes.running;

  const hasSpike =
    recorded &&
    !!rise(site.pm25) &&
    hourlySimulation.timeline.some((pt) => pt.pm25 > hourlySimulation.timeline[0]!.pm25 + 15);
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

  const dismissGuide = useCallback(() => {
    setGuideOpen(false);
    try {
      window.localStorage.setItem(GUIDE_STORAGE_KEY, '1');
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const id = window.location.pathname.match(/^\/p\/([^/]+)$/)?.[1];
    if (id)
      void api.getPlan(id, signal).then((res) => {
        if (signal.aborted) return;
        if (
          res.ok &&
          res.data.day &&
          res.data.day.date === res.data.plan.date &&
          res.data.day.sites[res.data.plan.groundId]
        ) {
          dispatch({ type: 'SHARED', plan: res.data.plan, mode: res.data.mode, day: res.data.day });
          window.history.replaceState({}, '', '/');
        } else
          dispatch({
            type: 'SET_SHARED_NOTICE',
            message: 'Shared plan unavailable. Showing the default plan.',
          });
      });
    async function sync() {
      const res = await api.getForecasts(signal);
      if (signal.aborted) return;
      if (res.ok) {
        try {
          for (const d of res.data) {
            if (d.kind !== 'forecast' || snapshots[d.date]?.kind === 'recorded') throw Error();
            for (const g of grounds) seriesFor(g.id, d);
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
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void sync();
    }, 300000);
    return () => {
      controller.abort();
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

  const handleShowSpike = () => {
    const example = Object.values(snapshots)
      .filter((d) => d.kind === 'recorded')
      .flatMap((d) =>
        grounds.map((g) => ({ date: d.date, groundId: g.id, event: rise(d.sites[g.id]!.pm25) })),
      )
      .sort((a, b) => (b.event?.delta ?? 0) - (a.event?.delta ?? 0))[0]!;
    if (example.event)
      dispatch({
        type: 'APPLY_PLAN',
        plan: {
          ...state.plan,
          date: example.date,
          groundId: example.groundId,
          startMinute: example.event.start * 60,
        },
        mode: 'hourly',
      });
  };

  return (
    <div className="caw-app-root" data-slot="app-shell">
      <HazeStage pm25={simulation.avgPm25} windFromDeg={weather[5]!} hasSpike={hasSpike} />
      <CursorEffects />
      <ClearingLoader />

      <div className="caw-foreground">
        <Header
          onReset={() => dispatch({ type: 'RESET' })}
          offline={state.offline}
          onOpenGuide={() => setGuideOpen(true)}
        />

        <MarqueeTicker
          ground={activeGround}
          compare={compare}
          source={(recorded ? 'Recorded' : 'CAMS forecast') + ' · ' + day.date + ' IST'}
        />

        <div className="caw-shell">
          {state.sharedNotice && (
            <p className="caw-shared-notice" role="status" data-slot="shared-notice">
              {state.sharedNotice}
            </p>
          )}

          {state.alerts.length > 0 && <Alerts alerts={state.alerts} />}

          <DataPicker />
          <div className="caw-layout-grid">
            <aside className="caw-rail" ref={railRef} id="setup-rail">
              <div className="co-panel caw-rail-card">
                <GroundSelector
                  grounds={state.grounds}
                  selectedId={state.plan.groundId}
                  onSelect={(groundId) => {
                    setMapHighlight(null);
                    dispatch({ type: 'SET_GROUND', groundId });
                  }}
                />
                <StartTimeControl
                  startMinute={state.plan.startMinute}
                  totalMinutes={totalMinutes}
                  limitMessage={state.limitMessage}
                  points={state.series.points}
                  onChange={(startMinute) => dispatch({ type: 'SET_START', startMinute })}
                />
                <ModeToggle mode={state.mode} onChange={(mode) => dispatch({ type: 'SET_MODE', mode })} />
                <KpiRow simulation={simulation} />
              </div>
            </aside>

            <main className="caw-main">
              <CompareWindows
                compare={compare}
                selectedStartMinute={state.plan.startMinute}
                onSelectStart={(startMinute) => dispatch({ type: 'SET_START', startMinute })}
              />

              <CaptainBrief
                simulation={simulation}
                offline={state.offline || state.pinned?.date === state.plan.date}
              />
              <div className="caw-split-grid">
                <ExposureByActivity plan={state.plan} simulation={simulation} />
                <TrainingEditor
                  plan={state.plan}
                  limitMessage={state.limitMessage}
                  alreadyDefault={alreadyDefault}
                  onChangeMinutes={(activityId, minutes) =>
                    dispatch({ type: 'SET_MINUTES', activityId, minutes })
                  }
                  onReset={() => dispatch({ type: 'RESET' })}
                />
              </div>

              <ExposureTimeline hourlySimulation={deferredHourly} onShowSpike={handleShowSpike} />

              <ScheduleStudio
                key={state.plan.groundId + state.plan.date}
                plan={state.plan}
                series={state.series}
                onChangeOrder={(order) => dispatch({ type: 'SET_ORDER', order })}
                onApplyPlan={(plan) => dispatch({ type: 'APPLY_PLAN', plan })}
              />

              <Matchup day={day} simulation={hourlySimulation} />
              <ModelCheck day={day} simulation={hourlySimulation} />
              <Weather weather={weather} hour={Math.floor(state.plan.startMinute / 60)} />
              <UncertaintyBand hourlySimulation={deferredHourly} />

              <div className="caw-split-grid">
                <EvidencePanel evidence={state.series.evidence} highlightedNote={mapHighlight} />
                <EnvironmentMap
                  key={activeGround.id}
                  ground={{ ...activeGround, map: { ...activeGround.map, windFromDeg: weather[5]! } }}
                  onSelectSource={setMapHighlight}
                />
              </div>

              <SaveShare
                key={JSON.stringify([state.plan, state.mode, day.fetchedAt])}
                fetchedAt={day.fetchedAt}
                ground={activeGround}
                plan={state.plan}
                mode={state.mode}
                simulation={simulation}
                compare={compare}
                offline={state.offline}
                onOffline={() => dispatch({ type: 'SET_OFFLINE', offline: true })}
              />

              <HowItsCalculated simulation={simulation} />
            </main>
          </div>
        </div>

        <Footer />

        {/* Mobile sticky summary bar */}
        <button
          type="button"
          className="caw-mobile-bar"
          onClick={() => railRef.current?.scrollIntoView({ behavior: 'smooth' })}
          aria-label="Scroll to session setup"
        >
          <span className="caw-mobile-meta">
            <strong>{activeGround.name}</strong> · {formatClock(state.plan.startMinute)} ·{' '}
            {state.mode === 'quick' ? 'Quick' : 'Hourly'}
          </span>
          <strong className="co-mono caw-mobile-ug">{formatUg(simulation.totalUg)} µg</strong>
        </button>

        <FirstRunGuide open={guideOpen} onClose={dismissGuide} />
      </div>
    </div>
  );
}
