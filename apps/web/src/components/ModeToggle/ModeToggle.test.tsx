import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { setMotionOverride } from '../../lib/motion';
import { ModeToggle } from './ModeToggle';

afterEach(() => {
  cleanup();
  setMotionOverride(null);
  sessionStorage.clear();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('ModeToggle', () => {
  it('toggles between quick and hourly modes and preserves state across rapid clicks', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    const onChange = vi.fn();
    const { rerender } = render(<ModeToggle mode="quick" onChange={onChange} />);

    const sw = screen.getByTestId('mode-switch');
    expect(sw.getAttribute('aria-checked')).toBe('false');
    expect(sw.getAttribute('data-state')).toBe('quick');

    fireEvent.click(sw);
    expect(onChange).toHaveBeenCalledWith('hourly');

    rerender(<ModeToggle mode="hourly" onChange={onChange} />);
    expect(sw.getAttribute('aria-checked')).toBe('true');
    expect(sw.getAttribute('data-state')).toBe('hourly');
    expect(screen.getByText(/hourly curve through the session/)).toBeTruthy();

    fireEvent.click(sw);
    fireEvent.click(sw);
    fireEvent.click(sw);
    expect(onChange).toHaveBeenCalledTimes(4);
    expect(onChange).toHaveBeenLastCalledWith('quick');
  });

  it('triggers 140ms squash animation only when motion is enabled, respecting reduced-motion override', () => {
    const animateMock = vi.fn();
    HTMLElement.prototype.animate = animateMock as unknown as typeof HTMLElement.prototype.animate;

    // Motion enabled -> squash animates
    vi.stubGlobal('matchMedia', (q: string) => ({
      matches: q.includes('reduce') ? false : true,
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
    const onChange = vi.fn();
    const { container } = render(<ModeToggle mode="quick" onChange={onChange} />);
    fireEvent.click(screen.getByTestId('mode-switch'));
    expect(animateMock).toHaveBeenCalledWith(
      [{ scale: '1 1' }, { scale: '.9 1' }, { scale: '1 1' }],
      140,
    );

    // OS prefers reduced motion -> no squash animation
    animateMock.mockClear();
    cleanup();
    vi.stubGlobal('matchMedia', (q: string) => ({
      matches: q.includes('reduce') ? true : false,
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
    render(<ModeToggle mode="quick" onChange={onChange} />);
    fireEvent.click(screen.getByTestId('mode-switch'));
    expect(animateMock).not.toHaveBeenCalled();

    // Session override 'enable' restores squash animation even when OS requests reduce
    setMotionOverride('enable');
    fireEvent.click(screen.getByTestId('mode-switch'));
    expect(animateMock).toHaveBeenCalledTimes(1);
    expect(container).toBeTruthy();
  });
});
