import React, { createContext, useContext, useMemo, useReducer } from 'react';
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
} from '@cleanair/contracts';
import { defaultPlan } from '../lib/engineAdapter';
import { grounds, latestRecorded, snapshots, seriesFor, type Day } from '@cleanair/forecast';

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

export function createInitialState(date = latestRecorded): AppState {
  const groundId = grounds[0]!.id;
  return {
    grounds,
    days: snapshots,
    pinned: null,
    plan: defaultPlan(groundId, date),
    mode: 'quick',
    series: seriesFor(groundId, snapshots[date]!),
    alerts: [],
    offline: false,
    notice: null,
    limitMessage: null,
    sharedNotice: null,
  };
}

export function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'SET_GROUND': {
      const groundId = action.groundId;
      if (groundId === state.plan.groundId) return state;
      const plan: Plan = { ...state.plan, groundId };
      const series = seriesFor(groundId, state.days[state.plan.date]!);
      return { ...state, plan, series, alerts: [], limitMessage: null };
    }
    case 'SET_START': {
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
        limitMessage: null,
      };
    }
    case 'SET_MINUTES': {
      const snapped = snapStep(action.minutes);
      const nextMinutes = { ...state.plan.minutes, [action.activityId]: snapped };
      const total = nextMinutes.warmup + nextMinutes.batting + nextMinutes.fielding + nextMinutes.running;
      if (state.plan.startMinute + total > DAY_END_MINUTE) {
        return { ...state, limitMessage: 'That would run past midnight' };
      }
      return {
        ...state,
        plan: { ...state.plan, minutes: nextMinutes },
        limitMessage: null,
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
        days: { ...state.days, [day.date]: day },
        alerts: [],
        pinned: day,
        sharedNotice: 'Loaded the saved plan and its original data snapshot.',
      };
    }
    case 'FORECASTS': {
      const days = { ...state.days };
      for (const day of action.days) {
        if (state.pinned?.date === day.date) continue;
        days[day.date] = day;
      }
      const current = days[state.plan.date]!;
      return {
        ...state,
        days,
        series:
          current === state.days[state.plan.date] ? state.series : seriesFor(state.plan.groundId, current),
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
    case 'RESET':
      const days = { ...state.days };
      if (state.pinned) {
        const original = snapshots[state.pinned.date];
        if (original) days[state.pinned.date] = original;
        else delete days[state.pinned.date];
      }
      return { ...createInitialState(), offline: state.offline, days };
  }
}

interface StoreValue {
  state: AppState;
  dispatch: React.Dispatch<AppAction>;
}

const StoreContext = createContext<StoreValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(appReducer, undefined, () => createInitialState());
  const value = useMemo(() => ({ state, dispatch }), [state]);
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useAppStore(): StoreValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useAppStore must be used inside StoreProvider');
  return ctx;
}
