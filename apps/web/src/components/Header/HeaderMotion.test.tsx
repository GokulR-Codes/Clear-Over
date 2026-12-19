import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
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

describe('Header sound control & session reduced-motion override', () => {
  it('syncs persistent Header sound toggle and surfaces blocked autoplay status cleanly', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: () => {}, removeEventListener: () => {} }));
    vi.stubGlobal(
      'AudioContext',
      class {
        state = 'suspended';
        resume = vi.fn().mockRejectedValue(new Error('NotAllowedError'));
        close = vi.fn().mockResolvedValue(undefined);
      },
    );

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

    const soundBtn = document.querySelector<HTMLButtonElement>('[data-slot="sound-toggle"]')!;
    expect(soundBtn.getAttribute('aria-pressed')).toBe('true');
    expect(soundBtn.getAttribute('data-sound')).toBe('on');
    expect(soundBtn.textContent).toContain('Sound ON');

    // Blocked browser audio reports status without turning off required sound preference
    fireEvent.click(soundBtn);
    await waitFor(() =>
      expect(document.body.textContent).toContain('Sound blocked by browser settings'),
    );
    expect(soundBtn.getAttribute('aria-pressed')).toBe('true');
    expect(sessionStorage.getItem('co_intro_sound_v1')).toBe('1');

    // Entrance enters straight into the opening video/poster with zero buttons inside .co-intro
    expect(document.querySelector('.co-intro')).toBeTruthy();
    expect(document.querySelectorAll('.co-intro button')).toHaveLength(0);
    expect(screen.queryByRole('button', { name: /Enter with sound/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /Skip intro/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /Mute sound/i })).toBeNull();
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
