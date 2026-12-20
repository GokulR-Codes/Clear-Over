import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { appReducer, createInitialState } from './state/store';
import { grounds, snapshots, seriesFor } from '@cleanair/forecast';
import { defaultPlan, simulate } from './lib/engineAdapter';
import { moveEarlier, moveItem, moveLater } from './lib/reorder';
import { App } from './App';
import { api } from './lib/api';

beforeEach(() => {
  vi.setSystemTime(new Date('2026-12-20T08:30:00Z'));
  sessionStorage.clear();
  sessionStorage.setItem(
    'co_captain_v1',
    JSON.stringify({ name: 'Virat', cityId: 'bengaluru', startMinute: 840, completed: true }),
  );
  // jsdom has no 2D canvas. Exercise the reduced-motion UI for rendered tests.
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('Clean Air Window', () => {
  it('replays the measured Silk Board rise in both modes', () => {
    const plan = { ...defaultPlan('st-johns', '2026-11-08'), startMinute: 1080 };
    const s = seriesFor(plan.groundId, snapshots[plan.date]!);
    expect(simulate(plan, s, 'quick').totalUg).toBe(260);
    expect(simulate(plan, s, 'hourly').totalUg).toBe(589.3);
  });
  it('clamps minutes and rejects midnight overflow in reducer', () => {
    const initial = createInitialState();
    const clamped = appReducer(initial, { type: 'SET_MINUTES', activityId: 'warmup', minutes: 120 });
    expect(clamped.plan.minutes.warmup).toBe(90);

    const late = appReducer(initial, { type: 'SET_START', startMinute: 1380 });
    expect(late.plan.startMinute).toBe(initial.plan.startMinute);
    expect(late.limitMessage).toBe('That would run past midnight');

    const reset = appReducer(clamped, { type: 'RESET' });
    expect(reset.plan.groundId).toBe(grounds[0]!.id);
    expect(reset.plan.startMinute).toBe(840);
    expect(reset.mode).toBe('hourly');
    expect(reset.plan.minutes.warmup).toBe(15);
  });

  it('reorders activities purely without mutation', () => {
    const base = ['warmup', 'running', 'batting', 'fielding'] as const;
    expect(moveItem(base, 1, 2)).toEqual(['warmup', 'batting', 'running', 'fielding']);
    expect(moveLater(base, 'warmup')).toEqual(['running', 'warmup', 'batting', 'fielding']);
    expect(moveEarlier(base, 'running')).toEqual(['running', 'warmup', 'batting', 'fielding']);
    expect(base[0]).toBe('warmup');
  });

  it('defaults to today in IST and keeps the ticket on the selected ground, date and time', async () => {
    const today = snapshots['2026-12-20']!;
    const tomorrow = { ...today, date: '2026-12-21' };
    vi.spyOn(api, 'getForecasts').mockResolvedValue({ ok: true, data: [today, tomorrow] });
    vi.spyOn(api, 'getAlerts').mockResolvedValue({ ok: true, data: [] });
    render(<App />);
    await screen.findByText('21 Dec');
    expect(document.querySelector('[data-date-card="2026-12-20"]')?.getAttribute('aria-pressed')).toBe('true');
    expect(document.querySelector('[data-date-card="2026-12-19"]')).toBeNull();
    fireEvent.click(document.querySelector('[data-date-card="2026-12-21"]')!);
    const venue = grounds[1]!;
    fireEvent.click(document.querySelector(`[data-venue-id="${venue.id}"]`)!);
    fireEvent.click(screen.getByRole('button', { name: '06:00' }));
    const ticket = document.querySelector('#ticket canvas')?.getAttribute('aria-label');
    expect(ticket).toContain(venue.name);
    expect(ticket).toContain('21 Dec 2026');
    expect(ticket).toContain('06:00 IST');
  });

  it('shows empty state when all training minutes are zero', () => {
    const base = createInitialState();
    let state = appReducer(base, { type: 'SET_MINUTES', activityId: 'warmup', minutes: 0 });
    state = appReducer(state, { type: 'SET_MINUTES', activityId: 'batting', minutes: 0 });
    state = appReducer(state, { type: 'SET_MINUTES', activityId: 'fielding', minutes: 0 });
    state = appReducer(state, { type: 'SET_MINUTES', activityId: 'running', minutes: 0 });
    const sim = simulate(state.plan, state.series, 'quick');
    expect(sim.totalMinutes).toBe(0);
    expect(sim.totalUg).toBe(0);
    expect(Number.isNaN(sim.totalUg)).toBe(false);
  });

  it('falls back to offline mode when fetch rejects', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.reject(new Error('network down'))),
    );
    render(<App />);
    expect(await screen.findByText(/^Offline$/i)).toBeTruthy();
  });

  it('updates schedule arrangement using Move later button', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.reject(new Error('offline'))),
    );
    render(<App />);
    fireEvent.click(screen.getByTestId('move-later-warmup'));
    const chips = screen.getAllByTestId(/^schedule-chip-/);
    expect(chips[1]?.getAttribute('data-testid')).toBe('schedule-chip-warmup');
    await screen.findByText(/^Offline$/i);
  });

  it('pins a shared plan, and resets every practice field', () => {
    const day = Object.values(snapshots).find((d) => d.kind === 'forecast')!;
    const plan = defaultPlan(grounds[1]!.id, day.date);
    const state = appReducer(createInitialState(), { type: 'SHARED', plan, mode: 'hourly', day });
    expect(state.series.evidence.sourceKind).toBe('cams');
    const reset = appReducer(state, { type: 'RESET' });
    expect(reset.plan).toEqual(defaultPlan(grounds[0]!.id, '2026-12-20'));
    expect(reset.mode).toBe('hourly');
  });
  it('uses the current minutes when applying and undoing an engine recommendation', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    render(<App />);
    await screen.findByText(/^Offline$/i);
    fireEvent.click(screen.getByTestId('find-lower-button'));
    expect(screen.getByText(/Recommended —/)).toBeTruthy();
    fireEvent.click(screen.getByLabelText('Increase Batting minutes'));
    fireEvent.click(screen.getByText('Apply new order'));
    expect(screen.getByTestId('editor-total-minutes').textContent).toContain('125 min');
    fireEvent.click(screen.getByText('Undo'));
    expect(screen.getByTestId('editor-total-minutes').textContent).toContain('125 min');
    expect(screen.getByLabelText(/Practice start/).getAttribute('aria-valuetext')).toContain('14:00 IST');
  });

  it('explains the live selection in the evidence panel', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(Error('offline')));
    render(<App />);
    await screen.findByText(/^Offline$/);
    fireEvent.click(screen.getByRole('button', { name: 'Show evidence' }));
    expect(screen.getByRole('region', { name: 'What drives the result' }).textContent).toContain('45 km');
    expect(screen.getByRole('region', { name: 'Around the ground' }).textContent).toContain(grounds[0]!.name);
  });
});
