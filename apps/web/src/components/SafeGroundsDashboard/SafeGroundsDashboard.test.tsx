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

describe('SafeGroundsDashboard calculation brief & replay fallback', () => {
  it('renders plain-English why-ground summary, atmospheric inputs, drill formula, and comparison bars', () => {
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
          sourceLabel="Bengaluru Ground Comparison"
          loadingCity={false}
          cityError={null}
          availableDates={[
            { date: '2026-12-19', kind: 'forecast' },
            { date: '2026-12-20', kind: 'forecast' },
          ]}
          startMinute={360}
          durationMinutes={120}
          activePoints={makeSeries('st-johns', 28).points}
          ranked={ranked}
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
          onSwitchToBengaluru={() => {}}
        />
      </LightingProvider>,
    );

    const brief = screen.getByLabelText('Why this ground and how metrics are calculated');
    expect(brief.textContent).toContain("How St. John's Grounds compares right now");
    expect(document.querySelector('[aria-label="Second ground"]')).toBeTruthy();
    expect(document.querySelector('.sgd-badge.is-prescribed')).toBeNull();
    expect(brief.textContent).toContain('less pollution entering your lungs');
    expect(brief.textContent).toContain('980 m');
    expect(brief.textContent).toContain('16 km/h');
    expect(brief.textContent).toContain('58%');
    expect(brief.textContent).toContain('20 L/min');
    expect(brief.textContent).toContain('65 L/min');
    expect(brief.textContent).toContain('÷ 750 µg =');
    expect(screen.queryByRole('button', { name: 'Replay intro' })).toBeNull();

    // Date & prediction window shows Saturday, 19 Dec 2026, allows 2 available dates, blacks out remaining 3
    const datePanel = document.querySelector('[data-slot="date-selection-panel"]')!;
    expect(datePanel.textContent).toContain('19 Dec 2026');
    const activeCards = document.querySelectorAll('[data-date-card][data-blackout="false"]');
    const blackedCards = document.querySelectorAll('[data-date-card][data-blackout="true"]');
    expect(activeCards).toHaveLength(2);
    expect(blackedCards).toHaveLength(3);
    expect((blackedCards[0] as HTMLButtonElement).disabled).toBe(true);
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
