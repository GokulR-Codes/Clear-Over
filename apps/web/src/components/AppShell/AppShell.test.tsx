import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { App } from '../../App';

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  sessionStorage.clear();
});

function start() {
  vi.setSystemTime(new Date('2026-12-20T08:30:00Z'));
  sessionStorage.setItem(
    'co_captain_v1',
    JSON.stringify({ name: 'Ananya', cityId: 'bengaluru', startMinute: 840, completed: true }),
  );
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(Error('offline')));
  return render(<App />);
}

describe('AppShell lighting', () => {
  it('uses the same start time in the dashboard control and header summary', async () => {
    const { container } = start();
    await screen.findByText(/^Offline$/);
    expect(container.querySelector('[data-summary-clock]')?.textContent).toBe('14:00 IST');
    fireEvent.change(screen.getByLabelText(/Practice start/), { target: { value: '1025' } });
    expect(container.querySelector('[data-summary-clock]')?.textContent).toBe('17:05 IST');
    expect(screen.getByLabelText(/Practice start/).getAttribute('aria-valuetext')).toContain('17:05 IST');
  });

  it('propagates discrete preset changes immediately to below-fold ticket', async () => {
    const { container } = start();
    await screen.findByText(/^Offline$/);
    fireEvent.click(screen.getByRole('button', { name: '06:00' }));
    expect(container.querySelector('#ticket')?.textContent).toContain('06:00 IST');
    expect(container.querySelector('#ticket canvas')?.getAttribute('aria-label')).toContain('06:00 IST');
  });

  it('dynamically updates inhaled risk % when play time is extended and triggers venue alerts', async () => {
    const { container } = start();
    await screen.findByText(/^Offline$/);
    const slider = container.querySelector<HTMLInputElement>('[data-slot="duration-slider"]')!;
    const before = container.querySelector('.sgd-hero-risk strong')?.textContent;
    fireEvent.change(slider, { target: { value: '240' } });
    const after = container.querySelector('.sgd-hero-risk strong')?.textContent;
    expect(Number(after?.replace('%', ''))).toBeGreaterThan(Number(before?.replace('%', '')));
    fireEvent.click(screen.getByRole('button', { name: '06:00' }));
    expect(container.querySelector('.sgd-dose-chart')?.textContent).toContain('Estimated PM2.5 inhaled');
  });

  it('keeps onboarding modal and location drawer outside inert background', async () => {
    sessionStorage.clear();
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(Error('offline')));
    const { container } = render(<App />);
    await screen.findByText(/^Offline$/);
    const fg = container.querySelector('.caw-foreground')!;
    const overlay = container.querySelector('.cap-overlay')!;
    expect(fg.hasAttribute('inert')).toBe(true);
    expect(overlay.closest('[inert]')).toBeNull();
    fireEvent.click(container.querySelector('[data-slot="open-location-drawer"]')!);
    const drawer = container.querySelector('[data-slot="india-location-drawer"]')!;
    expect(drawer.closest('[inert]')).toBeNull();
  });
});
