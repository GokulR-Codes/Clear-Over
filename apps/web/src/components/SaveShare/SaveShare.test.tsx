import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { grounds, snapshots, seriesFor } from '@cleanair/forecast';
import { defaultPlan, simulate } from '../../lib/engineAdapter';
import { api } from '../../lib/api';
import * as shareCard from '../../lib/shareCard';
import { SaveShare } from './SaveShare';

function setupBase() {
  vi.spyOn(shareCard, 'ticketFonts').mockResolvedValue(true);
  vi.spyOn(shareCard, 'drawTicket').mockImplementation(() => {});
  const day = Object.values(snapshots).find((d) => d.kind === 'recorded')!;
  const ground = grounds[0]!;
  const plan = defaultPlan(ground.id, day.date);
  const sim = simulate(plan, seriesFor(ground.id, day), 'quick');
  return { day, ground, plan, sim };
}

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('SaveShare', () => {
  it('handles loading state, successful save, and keyboard copy/select actions', async () => {
    const { day, ground, plan, sim } = setupBase();
    let resolveSave!: (v: Awaited<ReturnType<typeof api.savePlan>>) => void;
    vi.spyOn(api, 'savePlan').mockImplementation(
      () => new Promise((resolve) => { resolveSave = resolve; }),
    );
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });

    render(
      <SaveShare
        fetchedAt={day.fetchedAt}
        ground={ground}
        plan={plan}
        mode="quick"
        simulation={sim}
        offline={false}
        onOffline={() => {}}
      />,
    );

    const saveBtn = screen.getByRole('button', { name: 'Save plan' });
    fireEvent.click(saveBtn);
    const savingBtn = screen.getByRole('button', { name: 'Saving…' }) as HTMLButtonElement;
    expect(savingBtn.getAttribute('aria-busy')).toBe('true');
    expect(savingBtn.disabled).toBe(true);

    resolveSave({
      ok: true,
      data: {
        id: 'abc123',
        plan,
        mode: 'quick',
        label: null,
        totalUgAtSave: sim.totalUg,
        createdAt: '2026-12-19T00:00:00.000Z',
      },
    });

    await waitFor(() => expect(screen.getByLabelText('Saved plan link')).toBeTruthy());
    const input = screen.getByLabelText<HTMLInputElement>('Saved plan link');
    expect(input.value).toMatch(/\/p\/abc123$/);
    const selectSpy = vi.spyOn(input, 'select');
    fireEvent.focus(input);
    expect(selectSpy).toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Copy link' }));
    await waitFor(() => expect(screen.getByRole('status').textContent).toContain('Link copied.'));
  });

  it('shows server errors, notifies offline on network errors, and allows retrying save', async () => {
    const { day, ground, plan, sim } = setupBase();
    const onOffline = vi.fn();
    const saveSpy = vi
      .spyOn(api, 'savePlan')
      .mockResolvedValueOnce({ ok: false, error: { code: 'NETWORK', message: 'Offline', status: 0 } })
      .mockResolvedValueOnce({ ok: false, error: { code: 'INTERNAL', message: 'Server error', status: 500 } })
      .mockResolvedValueOnce({
        ok: true,
        data: {
          id: 'retry-ok',
          plan,
          mode: 'quick',
          label: null,
          totalUgAtSave: sim.totalUg,
          createdAt: '2026-12-19T00:00:00.000Z',
        },
      });

    render(
      <SaveShare
        fetchedAt={day.fetchedAt}
        ground={ground}
        plan={plan}
        mode="quick"
        simulation={sim}
        offline={false}
        onOffline={onOffline}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Save plan' }));
    await waitFor(() => expect(onOffline).toHaveBeenCalledTimes(1));
    expect(screen.getByRole('status').textContent).toContain('Cannot reach the API');

    fireEvent.click(screen.getByRole('button', { name: 'Save plan' }));
    await waitFor(() => expect(screen.getByRole('status').textContent).toContain('could not save'));

    fireEvent.click(screen.getByRole('button', { name: 'Save plan' }));
    await waitFor(() => expect(screen.getByLabelText('Saved plan link')).toBeTruthy());
    expect(saveSpy).toHaveBeenCalledTimes(3);
  });

  it('applies bounded pointer tilt only for mouse fine pointers and resets on leave/timeout', () => {
    vi.useFakeTimers();
    vi.stubGlobal('PointerEvent', class extends MouseEvent {
      pointerType: string;
      constructor(type: string, init: PointerEventInit = {}) {
        super(type, init);
        this.pointerType = init.pointerType ?? 'mouse';
      }
    });
    vi.stubGlobal('matchMedia', (q: string) => ({
      matches: !q.includes('reduce'),
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
    const { day, ground, plan, sim } = setupBase();
    const { container } = render(
      <SaveShare
        fetchedAt={day.fetchedAt}
        ground={ground}
        plan={plan}
        mode="quick"
        simulation={sim}
        offline={false}
        onOffline={() => {}}
      />,
    );
    const art = container.querySelector('.ticket-art')!;
    const canvas = container.querySelector('canvas')!;

    // Touch pointers do not apply tilt
    const touchMove = new PointerEvent('pointermove', { bubbles: true, pointerType: 'touch', clientX: 10, clientY: 10 });
    fireEvent(art, touchMove);
    expect(canvas.style.transform).toBe('');

    // Mouse speed delta drives clamped perspective tilt then resets after 150ms
    const move1 = new PointerEvent('pointermove', { bubbles: true, pointerType: 'mouse', clientX: 0, clientY: 0 });
    Object.defineProperty(move1, 'timeStamp', { value: 100 });
    const move2 = new PointerEvent('pointermove', { bubbles: true, pointerType: 'mouse', clientX: 200, clientY: 50 });
    Object.defineProperty(move2, 'timeStamp', { value: 110 });
    fireEvent(art, move1);
    fireEvent(art, move2);
    expect(canvas.style.transform).toContain('perspective(950px)');
    expect(canvas.style.transform).toContain('rotateY(4deg)');

    vi.advanceTimersByTime(150);
    expect(canvas.style.transform).toBe('');
  });
});
