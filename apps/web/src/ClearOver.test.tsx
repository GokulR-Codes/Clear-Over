import { describe, it, expect, vi, afterEach } from 'vitest';
import { act, render, screen, fireEvent } from '@testing-library/react';
import { grounds, latestRecorded, snapshots, seriesFor } from '@cleanair/forecast';
import { defaultPlan, simulate, compareWindows } from './lib/engineAdapter';
import { appReducer, createInitialState } from './state/store';
import { eligible, complete } from './components/OpeningSequence/IntroStateMachine';
import { at, commentary, RecordedRiseReplay } from './components/RecordedRiseReplay/RecordedRiseReplay';
import { CompareWindows, delta } from './components/CompareWindows/CompareWindows';
import { rotation } from './components/BallRailMarker/BallRailMarker';
import { ticketText } from './lib/shareCard';
import { tilt } from './components/SaveShare/SaveShare';
import { HoldButton } from './components/HoldButton/HoldButton';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
  sessionStorage.clear();
  localStorage.clear();
  history.replaceState({}, '', '/');
});

describe('entry and recovery', () => {
  it('remembers completion across visits and bypasses shared routes', () => {
    expect(eligible()).toBe(true);
    complete(true);
    expect(sessionStorage.getItem('co_intro_seen_v1')).toBe('1');
    sessionStorage.clear();
    expect(eligible()).toBe(false);
    localStorage.clear();
    history.replaceState({}, '', '/p/abc');
    expect(eligible()).toBe(false);
  });
  it('tolerates blocked storage', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw Error();
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw Error();
    });
    expect(eligible()).toBe(true);
    expect(() => complete(false)).not.toThrow();
  });
  it('preserves the pin during sync, rejects invalid edits, and detaches onto the latest revision', () => {
    const day = Object.values(snapshots).find((d) => d.kind === 'forecast')!;
    const plan = defaultPlan('st-johns', day.date);
    const pinned = appReducer(createInitialState(), { type: 'SHARED', plan, mode: 'quick', day });
    const fresh = structuredClone(day);
    fresh.fetchedAt = new Date(Date.parse(day.fetchedAt) + 60000).toISOString();
    fresh.sites[plan.groundId]!.pm25.fill(15);
    const synced = appReducer(pinned, { type: 'FORECASTS', days: [fresh] });
    expect(synced.series).toBe(pinned.series);
    expect(appReducer(synced, { type: 'SET_START', startMinute: 1380 }).pinned).toBe(day);
    const edited = appReducer(synced, { type: 'SET_MODE', mode: 'hourly' });
    expect(edited.pinned).toBeNull();
    expect(edited.series.points[14]!.pm25).toBe(15);
    expect(appReducer(synced, { type: 'RESET' }).days[day.date]).toBe(fresh);
  });
  it('keeps a working plan on corrupt incoming data', () => {
    const state = createInitialState();
    const bad = appReducer(state, {
      type: 'SHARED',
      day: snapshots[state.plan.date]!,
      mode: 'quick',
      plan: { ...state.plan, order: [] },
    });
    expect(bad.plan).toBe(state.plan);
    expect(bad.sharedNotice).toMatch(/Invalid/);
  });
  it('allows exactly midnight and rejects 22:05 for 120 minutes', () => {
    const late = appReducer(createInitialState(), { type: 'SET_START', startMinute: 1320 });
    expect(simulate(late.plan, late.series, late.mode).endMinute).toBe(1440);
    expect(appReducer(late, { type: 'SET_START', startMinute: 1325 }).limitMessage).toMatch(/midnight/);
    expect(
      appReducer(late, { type: 'SET_MINUTES', activityId: 'batting', minutes: -10 }).plan.minutes.batting,
    ).toBe(0);
    expect(appReducer(late, { type: 'SET_START', startMinute: NaN }).plan).toEqual(late.plan);
  });
});
describe('cricket controls', () => {
  const state = createInitialState(latestRecorded);
  const sim = simulate(state.plan, state.series, 'quick');
  it('avoids dividing by zero or invalid readings', () => {
    expect(delta(5, 0)).toBe('—');
    expect(delta(NaN, 7)).toBe('—');
    expect(delta(12, 10)).toBe('+20.0%');
    expect(delta(5, 10)).toBe('-50.0%');
  });
  it('labels tied minimums, missing windows and a custom start', () => {
    const compare = compareWindows(state.plan, state.series, 'quick');
    compare.windows = compare.windows.slice(0, 2).map((w) => ({ ...w, totalUg: 7 }));
    render(
      <CompareWindows
        compare={compare}
        selectedStartMinute={845}
        mass={7}
        empty={false}
        onSelectStart={() => {}}
      />,
    );
    expect(screen.getAllByText(/★ Lowest/)).toHaveLength(2);
    expect(screen.getAllByRole('button', { pressed: false })).toHaveLength(4);
    expect(screen.getAllByText('Unavailable')).toHaveLength(2);
  });
  it('rotates a full turn in thirty minutes', () =>
    expect(rotation(870) - rotation(840)).toBeCloseTo(2 * Math.PI));
  it('guards empty, singleton and out-of-range interpolation', () => {
    expect(at([], 0)).toBeNull();
    expect(at(sim.timeline.slice(0, 1), 900)).toBe(0);
    expect(at(sim.timeline, 9999)).toBe(sim.totalUg);
    expect(at(sim.timeline, -1)).toBe(0);
    expect(at(sim.timeline, NaN)).toBeNull();
    expect(at(sim.timeline, 842.5)).toBe(sim.timeline[1]!.cumulativeUg / 2);
  });
  it('describes falling concentrations independently of the mass comparison', () => {
    expect(commentary(60, 20, 80, 76)).toMatch(/fell.*10%/);
    expect(commentary(50.25, 225.5, 260, 589.3)).toContain('rose from 50.25 to 225.5');
    expect(commentary(0, 0, 0, 0)).not.toMatch(/precision|10%/);
  });
  it('loads engine points and inspects the recorded final minute with reduced motion', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const plan = { ...defaultPlan('st-johns', '2026-11-08'), startMinute: 1080 };
    const series = seriesFor(plan.groundId, snapshots[plan.date]!);
    render(
      <RecordedRiseReplay
        quick={simulate(plan, series, 'quick')}
        hourly={simulate(plan, series, 'hourly')}
        series={series}
        autoPlay
      />,
    );
    expect(screen.getByText('+329.3 µg')).toBeTruthy();
    expect(screen.getByLabelText('Replay minute').getAttribute('aria-valuetext')).toContain('225.5');
    fireEvent.keyDown(screen.getByLabelText('Replay minute'), { key: 'ArrowLeft' });
    expect(screen.getByText(/Minute 119/)).toBeTruthy();
  });
  it('exports the selected session as a team invite with the drill report, with bounded tilt', () => {
    const text = ticketText(grounds[0]!, sim);
    expect(text.number).toBe('340.3 µg');
    expect(text.time).toBe('14:00 IST');
    expect(text.date).toBe('Saturday, 21 Nov 2026');
    expect(text.invite).toContain('Whole squad, assemble for 120 minutes');
    expect(text.drills.map((drill) => drill.name)).toEqual(['Warm-up', 'Running drills', 'Batting', 'Fielding']);
    expect(text.drills[0]).toEqual({ name: 'Warm-up', time: '14:00–14:15', duration: '15 min', dose: '19.7 µg' });
    expect(text).not.toHaveProperty('source');
    expect(text).not.toHaveProperty('code');
    expect([tilt(20), tilt(-20), tilt(0)]).toEqual([4, -4, 0]);
  });
  it('cancels a hold on Escape and confirms once at 700 ms', () => {
    vi.useFakeTimers();
    vi.stubGlobal(
      'PointerEvent',
      class extends MouseEvent {
        pointerType = 'mouse';
      },
    );
    const confirm = vi.fn();
    render(<HoldButton label="Discard" onConfirm={confirm} />);
    const button = screen.getByRole('button');
    fireEvent.pointerDown(button, { button: 0 });
    fireEvent.keyDown(window, { key: 'Escape' });
    act(() => {
      vi.advanceTimersByTime(800);
    });
    expect(confirm).not.toHaveBeenCalled();
    fireEvent.pointerDown(button, { button: 0 });
    act(() => {
      vi.advanceTimersByTime(699);
    });
    expect(confirm).not.toHaveBeenCalled();
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(confirm).toHaveBeenCalledTimes(1);
  });
});
