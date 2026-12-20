import React, { createContext, useEffect, useContext, useMemo, useReducer } from 'react';
import {
  DAY_END_MINUTE,
  MAX_ACTIVITY_MIN,
  MIN_ACTIVITY_MIN,
  STEP_MIN,
  type ActivityId,
  type Alert,
  type ConcentrationSeries,
  type EstimationMode,
  type Ground,
  type Plan,
} from '@cleanair/contracts/constants';
import { defaultPlan, validatePlan } from '../lib/engineAdapter';
import { grounds, istDate, latestRecorded, snapshots, seriesFor, type Day } from '@cleanair/forecast';

export interface AppState {
  grounds: Ground[];
  days: Record<string, Day>;
  pinned: Day | null;
  plan: Plan;
  mode: EstimationMode;
  series: ConcentrationSeries;
  alerts: Alert[];
  offline: boolean;
  notice: string | null;
  limitMessage: string | null;
  sharedNotice: string | null;
}

export type AppAction =
  | { type: 'SET_GROUND'; groundId: string }
  | { type: 'SET_START'; startMinute: number }
  | { type: 'SET_MINUTES'; activityId: ActivityId; minutes: number }
  | { type: 'SET_ORDER'; order: ActivityId[] }
  | { type: 'SET_MODE'; mode: EstimationMode }
  | { type: 'APPLY_PLAN'; plan: Plan; mode?: EstimationMode; notice?: string }
  | { type: 'FORECASTS'; days: Day[] }
  | { type: 'SHARED'; plan: Plan; mode: EstimationMode; day: Day }
  | { type: 'SET_ALERTS'; alerts: Alert[] }
  | { type: 'SET_OFFLINE'; offline: boolean }
  | { type: 'SET_SHARED_NOTICE'; message: string | null }
  | { type: 'CLEAR_LIMIT_MESSAGE' }
  | { type: 'RESET' };

function sumMinutes(plan: Plan): number {
  return plan.minutes.warmup + plan.minutes.batting + plan.minutes.fielding + plan.minutes.running;
}

function snapStep(value: number): number {
  const clamped = Math.max(MIN_ACTIVITY_MIN, Math.min(MAX_ACTIVITY_MIN, value));
  return Math.round(clamped / STEP_MIN) * STEP_MIN;
}

function nextPracticeDate(days: Record<string, Day>, today = istDate()) {
  return Object.values(days)
    .filter((day) => day.kind === 'forecast' && day.date >= today)
    .map((day) => day.date)
    .sort()[0];
}

export function createInitialState(date = nextPracticeDate(snapshots) ?? latestRecorded): AppState {
  const groundId = grounds[0]!.id;
  return {
    grounds,
    days: snapshots,
    pinned: null,
    plan: defaultPlan(groundId, date),
    mode: 'hourly',
    series: seriesFor(groundId, snapshots[date]!),
    alerts: [],
    offline: false,
    notice: null,
    limitMessage: null,
    sharedNotice: null,
  };
}

function reducePlan(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'SET_GROUND': {
      const groundId = action.groundId;
      if (groundId === state.plan.groundId) return state;
      const plan: Plan = { ...state.plan, groundId };
      const series = seriesFor(groundId, state.days[state.plan.date]!);
      return { ...state, plan, series, alerts: [], limitMessage: null };
    }
    case 'SET_START': {
      if (!Number.isFinite(action.startMinute)) return { ...state, limitMessage: 'Choose a valid time.' };
      const snapped = Math.max(
        0,
        Math.min(DAY_END_MINUTE, Math.round(action.startMinute / STEP_MIN) * STEP_MIN),
      );
      if (snapped + sumMinutes(state.plan) > DAY_END_MINUTE) {
        return { ...state, limitMessage: 'That would run past midnight' };
      }
      return {
        ...state,
        plan: { ...state.plan, startMinute: snapped },
        limitMessage: snapped === action.startMinute ? null : 'Adjusted to a valid five-minute step.',
      };
    }
    case 'SET_MINUTES': {
      if (!Number.isFinite(action.minutes)) return { ...state, limitMessage: 'Enter valid minutes.' };
      const snapped = snapStep(action.minutes);
      const nextMinutes = { ...state.plan.minutes, [action.activityId]: snapped };
      const total = nextMinutes.warmup + nextMinutes.batting + nextMinutes.fielding + nextMinutes.running;
      if (state.plan.startMinute + total > DAY_END_MINUTE) {
        return { ...state, limitMessage: 'That would run past midnight' };
      }
      return {
        ...state,
        plan: { ...state.plan, minutes: nextMinutes },
        limitMessage: snapped === action.minutes ? null : 'Use 0–90 minutes in five-minute steps.',
      };
    }
    case 'SET_ORDER': {
      return {
        ...state,
        plan: { ...state.plan, order: [...action.order] },
        limitMessage: null,
      };
    }
    case 'SET_MODE':
      return { ...state, mode: action.mode };
    case 'APPLY_PLAN': {
      const total = sumMinutes(action.plan);
      if (action.plan.startMinute + total > DAY_END_MINUTE) {
        return { ...state, limitMessage: 'That would run past midnight' };
      }
      const { groundId, date } = action.plan;
      const sameSeries = state.series.groundId === groundId && state.series.date === date;
      return {
        ...state,
        series: sameSeries ? state.series : seriesFor(groundId, state.days[date]!),
        alerts: sameSeries ? state.alerts : [],
        plan: { ...action.plan, order: [...action.plan.order], minutes: { ...action.plan.minutes } },
        mode: action.mode ?? state.mode,
        notice: action.notice ?? null,
        limitMessage: null,
      };
    }
    case 'SHARED': {
      const { plan, day, mode } = action;
      return {
        ...state,
        plan,
        mode,
        series: seriesFor(plan.groundId, day),
        limitMessage: null,
        alerts: [],
        pinned: day,
        sharedNotice: 'Loaded the saved plan and its original data snapshot.',
      };
    }
    case 'FORECASTS': {
      const days = { ...state.days };
      for (const day of action.days) {
        if (days[day.date] && Date.parse(days[day.date]!.fetchedAt) > Date.parse(day.fetchedAt)) continue;
        days[day.date] = day;
      }
      if (state.pinned) return { ...state, days };
      const today = istDate();
      const date = (state.plan.date < today || state.plan.date === nextPracticeDate(state.days, today))
        ? nextPracticeDate(days, today) ?? state.plan.date
        : state.plan.date;
      const current = days[date]!;
      return {
        ...state,
        days,
        plan: date === state.plan.date ? state.plan : { ...state.plan, date },
        alerts: date === state.plan.date ? state.alerts : [],
        series: current === state.days[state.plan.date] ? state.series : seriesFor(state.plan.groundId, current),
      };
    }
    case 'SET_ALERTS':
      return { ...state, alerts: action.alerts };
    case 'SET_OFFLINE':
      return { ...state, offline: action.offline };
    case 'SET_SHARED_NOTICE':
      return { ...state, sharedNotice: action.message };
    case 'CLEAR_LIMIT_MESSAGE':
      return { ...state, limitMessage: null };
    case 'RESET': {
      const plan = defaultPlan(grounds[0]!.id, nextPracticeDate(state.days) ?? latestRecorded);
      return { ...createInitialState(), offline: state.offline, days: state.days, plan,
        series: seriesFor(plan.groundId, state.days[plan.date]!) };
    }
  }
}

export const LOCAL_PLAN = 'co_local_plan_v1';

export function validDay(day: Day) {
  if (
    !day ||
    !['recorded', 'forecast'].includes(day.kind) ||
    !Number.isFinite(Date.parse(day.fetchedAt)) ||
    !/^\d{4}-\d{2}-\d{2}$/.test(day.date)
  )
    return false;
  try {
    for (const ground of grounds) seriesFor(ground.id, day);
    return true;
  } catch {
    return false;
  }
}

// Saved readings never replace the working catalogue. Only a successful edit detaches a pin.
export function appReducer(state: AppState, action: AppAction): AppState {
  if (action.type === 'SHARED') {
    try {
      validatePlan(action.plan);
      if (
        action.plan.date !== action.day.date ||
        !validDay(action.day) ||
        !['quick', 'hourly'].includes(action.mode)
      )
        throw Error();
      return reducePlan(state, action);
    } catch {
      return { ...state, sharedNotice: 'Invalid saved plan. Your local plan is unchanged.' };
    }
  }
  if (
    !['SET_GROUND', 'SET_START', 'SET_MINUTES', 'SET_ORDER', 'SET_MODE', 'APPLY_PLAN'].includes(action.type)
  )
    return reducePlan(state, action);
  const newDate = action.type === 'APPLY_PLAN' ? action.plan.date : state.plan.date;
  if (!state.days[newDate])
    return { ...state, limitMessage: 'No current data for that day. Choose another date to edit this plan.' };
  try {
    const result = reducePlan(state, action);
    if (state.plan === result.plan && state.mode === result.mode) return result;
    validatePlan(result.plan);
    if (!state.pinned) return result;
    const series = seriesFor(result.plan.groundId, state.days[result.plan.date]!);
    return {
      ...result,
      series,
      pinned: null,
      alerts: [],
      sharedNotice: 'Editing a local copy with current readings. The saved link is unchanged.',
    };
  } catch {
    return { ...state, limitMessage: 'Invalid plan. Check the venue, time and drills.' };
  }
}

function restoreLocal() {
  const state = createInitialState();
  try {
    const raw = sessionStorage.getItem(LOCAL_PLAN);
    if (!raw) return state;
    const { plan, mode, forecast } = JSON.parse(raw);
    validatePlan(plan);
    if (!['quick', 'hourly'].includes(mode)) return state;
    if (
      forecast?.kind === 'forecast' &&
      forecast.date === plan.date &&
      snapshots[plan.date]?.kind !== 'recorded' &&
      validDay(forecast)
    ) {
      state.days = { ...state.days, [plan.date]: forecast };
    }
    const date = nextPracticeDate(state.days) ?? state.plan.date;
    const currentPlan = { ...plan, date };
    return { ...state, plan: currentPlan, series: seriesFor(plan.groundId, state.days[date]!) };
  } catch {
    return state;
  }
}

interface StoreValue {
  state: AppState;
  dispatch: React.Dispatch<AppAction>;
}

const StoreContext = createContext<StoreValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(appReducer, undefined, restoreLocal);
  const { plan, mode, pinned, days } = state;
  useEffect(() => {
    if (pinned) return;
    const persist = () => {
      const day = days[plan.date];
      try {
        sessionStorage.setItem(
          LOCAL_PLAN,
          JSON.stringify({ plan, mode, forecast: day?.kind === 'forecast' ? day : undefined }),
        );
      } catch {
        /* Storage can be disabled or full. */
      }
    };
    const timer = window.setTimeout(persist, 150);
    const onHidden = () => {
      if (document.visibilityState === 'hidden') persist();
    };
    window.addEventListener('pagehide', persist);
    window.addEventListener('beforeunload', persist);
    document.addEventListener('visibilitychange', onHidden);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('pagehide', persist);
      window.removeEventListener('beforeunload', persist);
      document.removeEventListener('visibilitychange', onHidden);
    };
  }, [plan, mode, pinned, days]);
  const value = useMemo(() => ({ state, dispatch }), [state]);
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useAppStore(): StoreValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useAppStore must be used inside StoreProvider');
  return ctx;
}
