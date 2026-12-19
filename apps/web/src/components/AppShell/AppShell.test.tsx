import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { App } from '../../App';

afterEach(() => {
  vi.unstubAllGlobals();
  sessionStorage.clear();
});

function start() {
  sessionStorage.setItem(
    'co_captain_v1',
    JSON.stringify({ name: 'Ananya', cityId: 'bengaluru', startMinute: 840, completed: true }),
  );
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(Error('offline')));
  return render(<App />);
}

function openDetails() {
  const btn = screen.queryByRole('button', { name: /Show details/i });
  if (btn) fireEvent.click(btn);
}

describe('AppShell lighting', () => {
  it('sets the actual stadium from the initial plan', async () => {
    const { container } = start();
    await screen.findByText(/Offline · saved data/);
    openDetails();
    expect(container.querySelector('.stadium')?.getAttribute('data-light')).toBe('afternoon');
  });

  it('changes lighting through the planner input and respects the boundary', async () => {
    const { container } = start();
    await screen.findByText(/Offline · saved data/);
    openDetails();
    for (const [minute, lighting] of [
      [360, 'dawn'],
      [600, 'morning'],
      [1020, 'afternoon'],
      [1025, 'floodlights'],
    ] as const) {
      fireEvent.change(screen.getByLabelText(/Practice start/), { target: { value: String(minute) } });
      expect(container.querySelector('.stadium')?.getAttribute('data-light')).toBe(lighting);
      expect(screen.getByLabelText(/Practice start/).getAttribute('aria-valuetext')).toContain('micrograms');
    }
  });

  it('propagates discrete preset changes immediately to below-fold ticket', async () => {
    const { container } = start();
    await screen.findByText(/Offline · saved data/);
    openDetails();
    fireEvent.click(screen.getByRole('button', { name: '06:00' }));
    expect(container.querySelector('#ticket')?.textContent).toContain('676.6 µg');
    expect(container.querySelector('#ticket canvas')?.getAttribute('aria-label')).toContain('06:00 IST');
  });

  it('dynamically updates inhaled risk % when play time is extended and triggers venue alerts', async () => {
    const { container } = start();
    await screen.findByText(/Offline · saved data/);
    const slider = container.querySelector<HTMLInputElement>('[data-slot="duration-slider"]')!;
    const before = container.querySelector('.sgd-hero-risk strong')?.textContent;
    fireEvent.change(slider, { target: { value: '240' } });
    const after = container.querySelector('.sgd-hero-risk strong')?.textContent;
    expect(Number(after?.replace('%', ''))).toBeGreaterThan(Number(before?.replace('%', '')));
    fireEvent.click(screen.getByRole('button', { name: '06:00' }));
    expect(container.querySelector('[data-slot="venue-alert"]')?.textContent).toContain('Capt. Ananya');
  });

  it('keeps onboarding modal and location drawer outside inert background', async () => {
    sessionStorage.clear();
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(Error('offline')));
    const { container } = render(<App />);
    await screen.findByText(/Offline · saved data/);
    const fg = container.querySelector('.caw-foreground')!;
    const overlay = container.querySelector('.cap-overlay')!;
    expect(fg.hasAttribute('inert')).toBe(true);
    expect(overlay.closest('[inert]')).toBeNull();
    fireEvent.click(container.querySelector('[data-slot="open-location-drawer"]')!);
    const drawer = container.querySelector('[data-slot="india-location-drawer"]')!;
    expect(drawer.closest('[inert]')).toBeNull();
  });
});
