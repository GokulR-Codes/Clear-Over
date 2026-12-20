import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { defaultPlan, evaluateCityVenues, scalePlanToDuration } from '@cleanair/core';
import { INDIA_CITIES } from '@cleanair/contracts/india';
import type { ConcentrationSeries } from '@cleanair/contracts/constants';
import { SafeGroundsDashboard } from './SafeGroundsDashboard';
import { OpeningSequence } from '../OpeningSequence/OpeningSequence';
import { LightingProvider } from '../TimeOfDayLighting/LightingContext';

afterEach(() => {
  cleanup();
  sessionStorage.clear();
  localStorage.clear();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

function makeSeries(groundId: string, pm25: number): ConcentrationSeries {
  return {
    groundId,
    date: '2026-12-19',
    points: Array.from({ length: 25 }, (_, h) => ({ minute: h * 60, pm25 })),
    evidence: {
      quality: 'sensor-near',
      sourceKind: 'cams',
      source: 'Open-Meteo CAMS',
      stationName: groundId,
      stationDistanceKm: 1.5,
      observedAt: '2026-12-19T06:00+05:30',
      fetchedAt: '2026-12-19T06:00:00Z',
      version: 1,
      missing: [],
      notes: [],
    },
  };
}

describe('Ground comparison and opening fallback', () => {
  it('shows a numerical reason and comparison bars when the selected ground ranks first', () => {
    const city = INDIA_CITIES.find((c) => c.id === 'bengaluru')!;
    const basePlan = scalePlanToDuration(defaultPlan("st-johns", '2026-12-19'), 120);
    const { ranked, safeCount, current } = evaluateCityVenues(
      [
        {
          id: 'st-johns',
          name: "St. John's Grounds",
          setting: 'Hospital campus',
          series: makeSeries('st-johns', 28),
          windKmh: 16,
          rainMm: 0,
          tempC: 24,
          humidityPct: 58,
          boundaryLayerM: 980,
        },
        {
          id: 'sarakki',
          name: 'Sarakki Pitch',
          setting: 'Park ground',
          series: makeSeries('sarakki', 52),
          windKmh: 4,
          rainMm: 0,
          tempC: 25,
          humidityPct: 68,
          boundaryLayerM: 420,
        },
      ],
      { ...basePlan, startMinute: 360 },
      'hourly',
    );

    render(
      <LightingProvider startMinute={360}>
        <SafeGroundsDashboard
          captainName="Virat"
          city={city}
          date="2026-12-19"
          loadingCity={false}
          cityError={null}
          availableDates={['2026-12-19', '2026-12-20']}
          startMinute={360}
          durationMinutes={120}
          activePoints={makeSeries('st-johns', 28).points}
          ranked={ranked}
          mode="hourly"
          safeCount={safeCount}
          current={current}
          alert={null}
          limitMessage={null}
          tempC={24}
          trainingLineup={<div data-testid="lineup-slot">Training lineup docked</div>}
          onSelectVenue={() => {}}
          onChangeStart={() => {}}
          onChangeDuration={() => {}}
          onSelectDate={() => {}}
          onOpenCityDrawer={() => {}}
          onOpenClockPicker={() => {}}
          onEditProfile={() => {}}
          onRetryCity={() => {}}
        />
      </LightingProvider>,
    );

    const brief = screen.getByRole('article', { name: "Why keep St. John's Grounds?" });
    expect(brief.textContent).toContain('28 µg/m³ at');
    expect(brief.textContent).toContain('52 µg/m³ at Sarakki Pitch');
    expect(brief.querySelectorAll('.sgd-ground-bars li')).toHaveLength(2);
    expect(screen.queryByText('★ Preferred')).toBeNull();

    const datePanel = screen.getByRole('region', { name: 'Practice dates' });
    expect(datePanel.textContent).toContain('19 Dec 2026');
    expect(datePanel.textContent).not.toMatch(/predict|forecast|recorded|blacked out/i);
    expect(datePanel.querySelectorAll('button')).toHaveLength(2);
    expect(datePanel.querySelector('[data-date-card="2026-12-19"]')?.getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByTestId('lineup-slot')).toBeTruthy();
  });

  it('engages smooth 2D canvas animation fallback directly on entrance when video decode fails', async () => {
    vi.useFakeTimers();
    vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }));
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockRejectedValue(new Error('NotSupportedError'));
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
    vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => null);

    render(
      <OpeningSequence>
        <div>Dashboard ready</div>
      </OpeningSequence>,
    );

    await act(async () => {
      await Promise.resolve();
    });

    expect(document.querySelector('[data-slot="canvas-delivery"]')).toBeTruthy();
    expect(document.querySelectorAll('.co-intro button')).toHaveLength(0);
  });
});
