import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { INDIA_CITIES, INDIA_STATES, INDIA_UNION_TERRITORIES } from '@cleanair/contracts/india';
import { CaptainOnboarding } from './CaptainOnboarding';
import { IndiaLocationDrawer } from '../IndiaLocationDrawer/IndiaLocationDrawer';
import { PracticeClockPicker } from '../PracticeClockPicker/PracticeClockPicker';

afterEach(() => {
  cleanup();
  sessionStorage.clear();
});

describe('Pan-India location drawer, clock picker & captain onboarding', () => {
  it('covers all 28 Indian States and all 8 Union Territories in the catalog and drawer', () => {
    expect(INDIA_STATES).toHaveLength(28);
    expect(INDIA_UNION_TERRITORIES).toHaveLength(8);
    const coveredRegions = new Set(INDIA_CITIES.map((c) => c.region));
    for (const st of INDIA_STATES) expect(coveredRegions.has(st)).toBe(true);
    for (const ut of INDIA_UNION_TERRITORIES) expect(coveredRegions.has(ut)).toBe(true);

    const onSelect = vi.fn();
    render(
      <IndiaLocationDrawer open selectedCityId="bengaluru" onSelect={onSelect} onClose={() => {}} />,
    );
    fireEvent.click(screen.getByRole('tab', { name: /UTs/ }));
    expect(screen.getByText('Ladakh')).toBeTruthy();
    expect(screen.getByText('Lakshadweep')).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: /All/ }));
    const regionNames = [...document.querySelectorAll('.ind-region-title span')].map((el) => el.textContent);
    const sortedCopy = [...regionNames].sort((a, b) => (a ?? '').localeCompare(b ?? ''));
    expect(regionNames).toEqual(sortedCopy);
    expect(regionNames[0]).toBe('Andaman and Nicobar Islands');
    expect(document.body.textContent).not.toMatch(/Recorded \+ Live/i);
    expect(document.body.textContent).not.toMatch(/Live CAMS/i);

    fireEvent.change(screen.getByPlaceholderText(/Search city/i), { target: { value: 'Leh' } });
    fireEvent.click(screen.getByRole('button', { name: /Leh/i }));
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: 'leh' }));
  });

  it('updates practice time cleanly from the cute clock picker controls', () => {
    const onChange = vi.fn();
    render(<PracticeClockPicker valueMinute={360} onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: 'PM' }));
    expect(onChange).toHaveBeenLastCalledWith(1080);
    fireEvent.click(screen.getByRole('button', { name: ':30' }));
    expect(onChange).toHaveBeenLastCalledWith(390);
    fireEvent.click(screen.getByRole('button', { name: '8 AM' }));
    expect(onChange).toHaveBeenLastCalledWith(480);
  });

  it('walks through Captain Name -> Location -> Clock Picker -> onComplete', () => {
    const onComplete = vi.fn();
    render(
      <CaptainOnboarding
        initialProfile={{ name: '', cityId: 'bengaluru', startMinute: 840, completed: false }}
        onComplete={onComplete}
      />,
    );
    const nextBtn = screen.getByRole('button', { name: /Next: Pick practice time/i });
    expect((nextBtn as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(screen.getByPlaceholderText(/Virat/i), { target: { value: 'Ananya' } });
    expect((nextBtn as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(nextBtn);

    fireEvent.click(screen.getByRole('button', { name: /Evening 6 PM/i }));
    fireEvent.click(screen.getByRole('button', { name: /Find safe grounds/i }));
    expect(onComplete).toHaveBeenCalledWith({
      name: 'Ananya',
      cityId: 'bengaluru',
      startMinute: 1080,
      completed: true,
    });
  });
});
