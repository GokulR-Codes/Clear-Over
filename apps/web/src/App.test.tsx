import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { appReducer, createInitialState } from './state/store';
import { grounds, latestRecorded, snapshots, seriesFor } from '@cleanair/forecast';
import { defaultPlan, simulate } from './lib/engineAdapter';
import { moveEarlier, moveItem, moveLater } from './lib/reorder';
import { App } from './App';

beforeEach(() => {
  sessionStorage.clear();
  sessionStorage.setItem(
    'co_captain_v1',
    JSON.stringify({ name: 'Virat', cityId: 'bengaluru', startMinute: 840, completed: true }),
  );
  // jsdom has no 2D canvas. Exercise the reduced-motion UI for rendered tests.
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
});

function openDetails() {
  const btn = screen.queryByRole('button', { name: /Show details/i });
  if (btn) fireEvent.click(btn);
}

afterEach(() => {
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
    expect(reset.mode).toBe('quick');
    expect(reset.plan.minutes.warmup).toBe(15);
  });

  it('reorders activities purely without mutation', () => {
    const base = ['warmup', 'running', 'batting', 'fielding'] as const;
    expect(moveItem(base, 1, 2)).toEqual(['warmup', 'batting', 'running', 'fielding']);
    expect(moveLater(base, 'warmup')).toEqual(['running', 'warmup', 'batting', 'fielding']);
    expect(moveEarlier(base, 'running')).toEqual(['running', 'warmup', 'batting', 'fielding']);
    expect(base[0]).toBe('warmup');
  });

  it('keeps local brief, recorded replay and reset consistent when offline', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    render(<App />);
    await screen.findByText(/Offline · saved data/);
    openDetails();
    expect(await screen.findByTestId('model-total')).toBeTruthy();
    fireEvent.click(screen.getByText('Replay a recorded rise'));
    expect(screen.getByTestId('kpi-total-ug').textContent).toContain('589.3');
    expect(screen.getByText(/you'd inhale an estimated 589.3/)).toBeTruthy();
    fireEvent.click(screen.getByTestId('mode-switch'));
    expect(screen.getByTestId('kpi-total-ug').textContent).toContain('260.0');
    fireEvent.click(screen.getByText('Reset plan'));
    expect(screen.getByTestId('start-time-readout').textContent).toBe('14:00 IST');
    expect(document.body.textContent).not.toMatch(/NaN|Infinity|synthetic/i);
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
    expect(await screen.findByText(/Offline · saved data/i)).toBeTruthy();
  });

  it('updates schedule arrangement using Move later button', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.reject(new Error('offline'))),
    );
    render(<App />);
    openDetails();
    fireEvent.click(screen.getByTestId('move-later-warmup'));
    const chips = screen.getAllByTestId(/^schedule-chip-/);
    expect(chips[1]?.getAttribute('data-testid')).toBe('schedule-chip-warmup');
    await screen.findByText(/Offline · saved data/i);
  });

  it('pins a shared plan, and resets every practice field', () => {
    const day = Object.values(snapshots).find((d) => d.kind === 'forecast')!;
    const plan = defaultPlan(grounds[1]!.id, day.date);
    const state = appReducer(createInitialState(), { type: 'SHARED', plan, mode: 'hourly', day });
    expect(state.series.evidence.sourceKind).toBe('cams');
    const reset = appReducer(state, { type: 'RESET' });
    expect(reset.plan).toEqual(defaultPlan(grounds[0]!.id, latestRecorded));
    expect(reset.mode).toBe('quick');
  });
  it('uses the current minutes when applying and undoing an engine recommendation', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    render(<App />);
    await screen.findByText(/Offline · saved data/i);
    openDetails();
    fireEvent.click(screen.getByTestId('find-lower-button'));
    expect(screen.getByText(/Recommended —/)).toBeTruthy();
    fireEvent.click(screen.getByLabelText('Increase Batting minutes'));
    fireEvent.click(screen.getByText('Apply new order'));
    expect(screen.getByTestId('editor-total-minutes').textContent).toContain('125 min');
    fireEvent.click(screen.getByText('Undo'));
    expect(screen.getByTestId('editor-total-minutes').textContent).toContain('125 min');
    expect(screen.getByTestId('start-time-readout').textContent).toBe('14:00 IST');
  });

  it('compares two plans with matching minutes and editable venue', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    render(<App />);
    await screen.findByText(/Offline · saved data/);
    openDetails();
    fireEvent.change(screen.getByLabelText('Plan B start'), { target: { value: '840' } });
    expect(screen.getByTestId('plan-difference').textContent).toMatch(/same estimated mass/);
    fireEvent.change(screen.getByLabelText('Plan B ground'), { target: { value: grounds[1]!.id } });
    expect(screen.getByTestId('plan-difference').textContent).toMatch(/than A/);
  });
});
