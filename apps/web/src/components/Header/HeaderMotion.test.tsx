import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { OpeningSequence } from '../OpeningSequence/OpeningSequence';
import { setMotionOverride } from '../../lib/motion';
import { Header } from './Header';
import { Footer } from '../Footer/Footer';

afterEach(() => {
  cleanup();
  setMotionOverride(null);
  sessionStorage.clear();
  localStorage.clear();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('Header and intro motion', () => {
  it('shows the intro without sound controls or audio setup', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: () => {}, removeEventListener: () => {} }));
    const audioContext = vi.fn();
    vi.stubGlobal('AudioContext', audioContext);

    render(
      <OpeningSequence>
        <Header
          ground="St. John's"
          date="2026-11-21"
          time="14:00"
          mass="340.3"
          offline={false}
          onOpenGuide={() => {}}
          onReset={() => {}}
        />
      </OpeningSequence>,
    );

    expect(document.querySelector('.co-intro')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /sound/i })).toBeNull();
    expect(audioContext).not.toHaveBeenCalled();
  });

  it('provides a session-scoped Enable motion override when OS prefers-reduced-motion: reduce', () => {
    vi.stubGlobal('matchMedia', (q: string) => ({
      matches: q.includes('reduce'),
      addEventListener: () => {},
      removeEventListener: () => {},
    }));

    render(<Footer />);
    const toggle = screen.getByRole('button', { name: 'Enable motion' });
    expect(toggle.getAttribute('aria-pressed')).toBe('false');
    expect(document.documentElement.dataset.motion).toBeUndefined();

    fireEvent.click(toggle);
    expect(screen.getByRole('button', { name: 'Use reduced motion' }).getAttribute('aria-pressed')).toBe('true');
    expect(document.documentElement.dataset.motion).toBe('enabled');
    expect(sessionStorage.getItem('co_motion_override_v1')).toBe('enable');

    fireEvent.click(screen.getByRole('button', { name: 'Use reduced motion' }));
    expect(screen.getByRole('button', { name: 'Enable motion' }).getAttribute('aria-pressed')).toBe('false');
    expect(sessionStorage.getItem('co_motion_override_v1')).toBeNull();
  });
});
