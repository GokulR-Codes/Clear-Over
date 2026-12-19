import { useState } from 'react';
import { findIndiaCity, INDIA_CITIES, type IndiaCity } from '@cleanair/contracts/india';
import { IndiaLocationDrawer } from '../IndiaLocationDrawer/IndiaLocationDrawer';
import { PracticeClockPicker } from '../PracticeClockPicker/PracticeClockPicker';
import './CaptainOnboarding.css';

export interface CaptainProfile {
  name: string;
  cityId: string;
  startMinute: number;
  completed: boolean;
}

const STORAGE_KEY = 'co_captain_v1';

export function loadCaptainProfile(): CaptainProfile {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<CaptainProfile>;
      if (parsed && typeof parsed.cityId === 'string' && findIndiaCity(parsed.cityId)) {
        return {
          name: typeof parsed.name === 'string' ? parsed.name : '',
          cityId: parsed.cityId,
          startMinute: typeof parsed.startMinute === 'number' ? parsed.startMinute : 840,
          completed: Boolean(parsed.completed),
        };
      }
    }
  } catch {
    /* ignore storage failures */
  }
  return { name: '', cityId: 'bengaluru', startMinute: 840, completed: false };
}

export function saveCaptainProfile(profile: CaptainProfile) {
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch {
    /* ignore storage failures */
  }
}

interface CaptainOnboardingProps {
  initialProfile: CaptainProfile;
  initialStep?: 'identity' | 'time';
  onComplete: (profile: CaptainProfile) => void;
}

export function CaptainOnboarding({
  initialProfile,
  initialStep = 'identity',
  onComplete,
}: CaptainOnboardingProps) {
  const [step, setStep] = useState<'identity' | 'time'>(initialStep);
  const [name, setName] = useState(initialProfile.name);
  const [cityId, setCityId] = useState(initialProfile.cityId || INDIA_CITIES[0]!.id);
  const [startMinute, setStartMinute] = useState(initialProfile.startMinute || 840);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const city: IndiaCity = findIndiaCity(cityId) ?? INDIA_CITIES[0]!;
  const canContinue = name.trim().length > 0 && !!city;

  return (
    <div className="cap-overlay" role="dialog" aria-modal="true" aria-label="Captain setup">
      <div className="cap-card">
        <div className="cap-steps" aria-hidden="true">
          <span className={step === 'identity' ? 'is-active' : 'is-done'}>1 · Captain &amp; City</span>
          <span className={step === 'time' ? 'is-active' : ''}>2 · Practice Time</span>
        </div>

        {step === 'identity' ? (
          <div className="cap-body">
            <div>
              <span className="co-eyebrow">Match-day check-in</span>
              <h1>Who&apos;s leading the squad?</h1>
              <p>Tell us your name and pick any city or Union Territory in India to find safer grounds.</p>
            </div>

            <label className="cap-field">
              <span>Captain&apos;s name</span>
              <input
                type="text"
                data-captain-focus
                placeholder="e.g. Virat, Ananya, Rohan…"
                value={name}
                maxLength={40}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && canContinue) setStep('time');
                }}
              />
            </label>

            <div className="cap-field">
              <span>Location (All 28 States &amp; 8 UTs)</span>
              <button
                type="button"
                className="cap-city-trigger"
                data-slot="open-location-drawer"
                onClick={() => setDrawerOpen(true)}
              >
                <div>
                  <strong>
                    {city.name}, {city.region}
                  </strong>
                  <small>
                    {city.venues.length} cricket grounds across {city.region}
                  </small>
                </div>
                <span className="cap-city-cta">Change →</span>
              </button>
            </div>

            <div className="cap-actions">
              <button
                type="button"
                className="co-btn-primary cap-next-btn"
                disabled={!canContinue}
                onClick={() => setStep('time')}
              >
                Next: Pick practice time →
              </button>
            </div>
          </div>
        ) : (
          <div className="cap-body">
            <div>
              <span className="co-eyebrow">
                Capt. {name.trim()} · {city.name}
              </span>
              <h1>When are you hitting the nets?</h1>
              <p>Tap an hour on the clock to check which grounds are safest to play right then.</p>
            </div>

            <PracticeClockPicker valueMinute={startMinute} onChange={setStartMinute} />

            <div className="cap-actions cap-actions-split">
              <button
                type="button"
                className="co-btn-secondary"
                onClick={() => setStep('identity')}
              >
                ← Change city
              </button>
              <button
                type="button"
                className="co-btn-primary cap-next-btn"
                data-slot="finish-onboarding"
                onClick={() =>
                  onComplete({
                    name: name.trim(),
                    cityId: city.id,
                    startMinute,
                    completed: true,
                  })
                }
              >
                Find safe grounds →
              </button>
            </div>
          </div>
        )}
      </div>

      <IndiaLocationDrawer
        open={drawerOpen}
        selectedCityId={cityId}
        onSelect={(picked) => setCityId(picked.id)}
        onClose={() => setDrawerOpen(false)}
      />
    </div>
  );
}
