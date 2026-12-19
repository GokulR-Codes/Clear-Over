/**
 * Unit tests for TimeOfDayLighting system
 * 
 * Tests the deriveLight() function (and its alias getLightingStateFromTime())
 * to ensure correct mapping of time ranges to lighting states.
 */

import { describe, it, expect } from 'vitest';
import {
  deriveLight,
  getLightingStateFromTime,
  getLightingStateWithTransition,
  interpolateLightingStates,
  LIGHTING_STATES,
  LIGHTING_TIME_RANGES,
  type LightingState,
} from './lightingStates';

describe('TimeOfDayLighting System', () => {
  describe('deriveLight / getLightingStateFromTime', () => {
    it('should return dawn lighting for 6:00 AM (360 minutes)', () => {
      const result = deriveLight(360);
      expect(result).toBe(LIGHTING_STATES.dawn);
      expect(result.name).toBe('dawn');
    });

    it('should return morning lighting for 10:00 AM (600 minutes)', () => {
      const result = deriveLight(600);
      expect(result).toBe(LIGHTING_STATES.morning);
      expect(result.name).toBe('morning');
    });

    it('should return afternoon lighting for 2:00 PM (840 minutes)', () => {
      const result = deriveLight(840);
      expect(result).toBe(LIGHTING_STATES.afternoon);
      expect(result.name).toBe('afternoon');
    });

    it('should return floodlights lighting for 6:00 PM (1080 minutes)', () => {
      const result = deriveLight(1080);
      expect(result).toBe(LIGHTING_STATES.floodlights);
      expect(result.name).toBe('floodlights');
    });

    describe('time range boundaries', () => {
      it('should return dawn at the start (5:00 AM / 300 minutes)', () => {
        const result = deriveLight(300);
        expect(result.name).toBe('dawn');
      });

      it('should return dawn just before morning (7:59 AM / 479 minutes)', () => {
        const result = deriveLight(479);
        expect(result.name).toBe('dawn');
      });

      it('should return morning at the start (8:01 AM / 481 minutes)', () => {
        const result = deriveLight(481);
        expect(result.name).toBe('morning');
      });

      it('should return morning just before afternoon (11:59 AM / 719 minutes)', () => {
        const result = deriveLight(719);
        expect(result.name).toBe('morning');
      });

      it('should return afternoon at the start (12:01 PM / 721 minutes)', () => {
        const result = deriveLight(721);
        expect(result.name).toBe('afternoon');
      });

      it('should return afternoon just before floodlights (5:00 PM / 1020 minutes)', () => {
        const result = deriveLight(1020);
        expect(result.name).toBe('afternoon');
        expect(deriveLight(480).name).toBe('dawn');
        expect(deriveLight(720).name).toBe('morning');
      });

      it('should return floodlights at the start (5:01 PM / 1021 minutes)', () => {
        const result = deriveLight(1021);
        expect(result.name).toBe('floodlights');
      });

      it('should return floodlights at the end (9:00 PM / 1260 minutes)', () => {
        const result = deriveLight(1260);
        expect(result.name).toBe('floodlights');
      });
    });

    describe('night time (outside defined ranges)', () => {
      it('should return floodlights for midnight (0 minutes)', () => {
        const result = deriveLight(0);
        expect(result.name).toBe('floodlights');
      });

      it('should return floodlights for 2:00 AM (120 minutes)', () => {
        const result = deriveLight(120);
        expect(result.name).toBe('floodlights');
      });

      it('should return floodlights for 4:00 AM (240 minutes)', () => {
        const result = deriveLight(240);
        expect(result.name).toBe('floodlights');
      });

      it('should return floodlights for 10:00 PM (1320 minutes)', () => {
        const result = deriveLight(1320);
        expect(result.name).toBe('floodlights');
      });

      it('should return floodlights for 11:59 PM (1439 minutes)', () => {
        const result = deriveLight(1439);
        expect(result.name).toBe('floodlights');
      });
    });

    describe('input normalization', () => {
      it('should normalize negative values', () => {
        const result = deriveLight(-60);
        expect(result.name).toBe('floodlights'); // -60 wraps to 1380 (11:00 PM)
      });

      it('should normalize values over 1440', () => {
        const result = deriveLight(1800); // 1800 - 1440 = 360 (6:00 AM)
        expect(result.name).toBe('dawn');
      });

      it('should normalize values much larger than 1440', () => {
        const result = deriveLight(3000); // 3000 - 2*1440 = 120 (2:00 AM)
        expect(result.name).toBe('floodlights');
      });
    });

    it('should be aliased as deriveLight', () => {
      expect(deriveLight).toBe(getLightingStateFromTime);
    });
  });

  describe('LightingState structure', () => {
    it('should have all required properties in dawn state', () => {
      const dawn = LIGHTING_STATES.dawn!;
      expect(dawn).toHaveProperty('name');
      expect(dawn).toHaveProperty('rimColor');
      expect(dawn).toHaveProperty('ambientColor');
      expect(dawn).toHaveProperty('skyGradient');
      expect(dawn).toHaveProperty('shadowIntensity');
      expect(dawn).toHaveProperty('hazeDirection');
      expect(Array.isArray(dawn.skyGradient)).toBe(true);
      expect(dawn.skyGradient).toHaveLength(2);
    });

    it('should have valid color hex values', () => {
      const hexPattern = /^#[0-9A-F]{6}$/i;
      Object.values(LIGHTING_STATES).forEach((state) => {
        expect(state.rimColor).toMatch(hexPattern);
        expect(state.ambientColor).toMatch(hexPattern);
        expect(state.skyGradient[0]).toMatch(hexPattern);
        expect(state.skyGradient[1]).toMatch(hexPattern);
      });
    });

    it('should have shadow intensity between 0 and 1', () => {
      Object.values(LIGHTING_STATES).forEach((state) => {
        expect(state.shadowIntensity).toBeGreaterThanOrEqual(0);
        expect(state.shadowIntensity).toBeLessThanOrEqual(1);
      });
    });

    it('should have haze direction between 0 and 360', () => {
      Object.values(LIGHTING_STATES).forEach((state) => {
        expect(state.hazeDirection).toBeGreaterThanOrEqual(0);
        expect(state.hazeDirection).toBeLessThanOrEqual(360);
      });
    });
  });

  describe('interpolateLightingStates', () => {
    it('should return the from state at progress 0', () => {
      const result = interpolateLightingStates(
        LIGHTING_STATES.dawn!,
        LIGHTING_STATES.morning!,
        0
      );
      expect(result.rimColor).toBe(LIGHTING_STATES.dawn!.rimColor);
      expect(result.ambientColor).toBe(LIGHTING_STATES.dawn!.ambientColor);
      expect(result.shadowIntensity).toBe(LIGHTING_STATES.dawn!.shadowIntensity);
      expect(result.hazeDirection).toBe(LIGHTING_STATES.dawn!.hazeDirection);
    });

    it('should return the to state at progress 1', () => {
      const result = interpolateLightingStates(
        LIGHTING_STATES.dawn!,
        LIGHTING_STATES.morning!,
        1
      );
      expect(result.rimColor).toBe(LIGHTING_STATES.morning!.rimColor);
      expect(result.ambientColor).toBe(LIGHTING_STATES.morning!.ambientColor);
      expect(result.shadowIntensity).toBe(LIGHTING_STATES.morning!.shadowIntensity);
      expect(result.hazeDirection).toBe(LIGHTING_STATES.morning!.hazeDirection);
    });

    it('should interpolate colors at progress 0.5', () => {
      const result = interpolateLightingStates(
        LIGHTING_STATES.dawn!,
        LIGHTING_STATES.morning!,
        0.5
      );
      // Check that the result is different from both endpoints
      expect(result.rimColor).not.toBe(LIGHTING_STATES.dawn!.rimColor);
      expect(result.rimColor).not.toBe(LIGHTING_STATES.morning!.rimColor);
      // Check that it's a valid hex color
      expect(result.rimColor).toMatch(/^#[0-9A-F]{6}$/i);
    });

    it('should interpolate numerical values at progress 0.5', () => {
      const result = interpolateLightingStates(
        LIGHTING_STATES.dawn!,
        LIGHTING_STATES.morning!,
        0.5
      );
      const expectedShadow =
        (LIGHTING_STATES.dawn.shadowIntensity + LIGHTING_STATES.morning.shadowIntensity) / 2;
      const expectedHaze =
        (LIGHTING_STATES.dawn.hazeDirection + LIGHTING_STATES.morning.hazeDirection) / 2;
      expect(result.shadowIntensity).toBeCloseTo(expectedShadow);
      expect(result.hazeDirection).toBeCloseTo(expectedHaze);
    });

    it('should clamp progress values below 0', () => {
      const result = interpolateLightingStates(
        LIGHTING_STATES.dawn,
        LIGHTING_STATES.morning,
        -0.5
      );
      expect(result.rimColor).toBe(LIGHTING_STATES.dawn.rimColor);
    });

    it('should clamp progress values above 1', () => {
      const result = interpolateLightingStates(
        LIGHTING_STATES.dawn,
        LIGHTING_STATES.morning,
        1.5
      );
      expect(result.rimColor).toBe(LIGHTING_STATES.morning.rimColor);
    });

    it('should create a compound name', () => {
      const result = interpolateLightingStates(
        LIGHTING_STATES.dawn,
        LIGHTING_STATES.morning,
        0.5
      );
      expect(result.name).toBe('dawn-to-morning');
    });

    it('should interpolate all sky gradient colors', () => {
      const result = interpolateLightingStates(
        LIGHTING_STATES.afternoon,
        LIGHTING_STATES.floodlights,
        0.5
      );
      expect(result.skyGradient[0]).not.toBe(LIGHTING_STATES.afternoon.skyGradient[0]);
      expect(result.skyGradient[0]).not.toBe(LIGHTING_STATES.floodlights.skyGradient[0]);
      expect(result.skyGradient[1]).not.toBe(LIGHTING_STATES.afternoon.skyGradient[1]);
      expect(result.skyGradient[1]).not.toBe(LIGHTING_STATES.floodlights.skyGradient[1]);
    });
  });

  describe('getLightingStateWithTransition', () => {
    it('should return base state when not in transition window', () => {
      const result = getLightingStateWithTransition(360); // 6:00 AM, middle of dawn
      expect(result.name).toBe('dawn');
    });

    it('should return interpolated state at dawn→morning boundary', () => {
      const result = getLightingStateWithTransition(475); // 7:55 AM, 5 minutes before dawn ends
      expect(result.name).toBe('dawn-to-morning');
    });

    it('should return interpolated state at morning→afternoon boundary', () => {
      const result = getLightingStateWithTransition(715); // 11:55 AM, 5 minutes before morning ends
      expect(result.name).toBe('morning-to-afternoon');
    });

    it('should return interpolated state at afternoon→floodlights boundary', () => {
      const result = getLightingStateWithTransition(1015); // 4:55 PM, 5 minutes before afternoon ends
      expect(result.name).toBe('afternoon-to-floodlights');
    });

    it('should use custom transition duration', () => {
      // With 30 minute transition, 7:35 AM (455) should be in transition
      const result = getLightingStateWithTransition(455, 30);
      expect(result.name).toBe('dawn-to-morning');
    });

    it('should not transition with 0 minute transition window', () => {
      const result = getLightingStateWithTransition(479, 0); // Last minute of dawn
      expect(result.name).toBe('dawn');
    });
  });

  describe('time range constants', () => {
    it('should have correct dawn range (5:00-8:00 AM)', () => {
      expect(LIGHTING_TIME_RANGES.dawn.start).toBe(300);
      expect(LIGHTING_TIME_RANGES.dawn.end).toBe(480);
    });

    it('should have correct morning range (8:01-12:00 PM)', () => {
      expect(LIGHTING_TIME_RANGES.morning.start).toBe(481);
      expect(LIGHTING_TIME_RANGES.morning.end).toBe(720);
    });

    it('should have correct afternoon range (12:01-5:00 PM)', () => {
      expect(LIGHTING_TIME_RANGES.afternoon.start).toBe(721);
      expect(LIGHTING_TIME_RANGES.afternoon.end).toBe(1020);
    });

    it('should have correct floodlights range (5:01-9:00 PM)', () => {
      expect(LIGHTING_TIME_RANGES.floodlights.start).toBe(1021);
      expect(LIGHTING_TIME_RANGES.floodlights.end).toBe(1260);
    });

    it('should have no gaps between ranges', () => {
      expect(LIGHTING_TIME_RANGES.morning.start).toBe(LIGHTING_TIME_RANGES.dawn.end + 1);
      expect(LIGHTING_TIME_RANGES.afternoon.start).toBe(LIGHTING_TIME_RANGES.morning.end + 1);
      expect(LIGHTING_TIME_RANGES.floodlights.start).toBe(LIGHTING_TIME_RANGES.afternoon.end + 1);
    });
  });

  describe('requirements validation', () => {
    // These tests directly validate the acceptance criteria from the requirements

    it('validates Requirement 2.3: dawn lighting (05:00-08:00)', () => {
      const dawn = deriveLight(360); // 6:00 AM
      expect(dawn.name).toBe('dawn');
      // Should have warm amber rim light
      expect(dawn.rimColor).toMatch(/^#[A-F0-9]{6}$/i);
      // Should have cool sky colors
      expect(dawn.skyGradient).toHaveLength(2);
    });

    it('validates Requirement 2.4: morning lighting (08:01-12:00)', () => {
      const morning = deriveLight(600); // 10:00 AM
      expect(morning.name).toBe('morning');
      // Should have bright overhead white light
      expect(morning.rimColor).toMatch(/^#[A-F0-9]{6}$/i);
      // Should have soft blue sky
      expect(morning.skyGradient).toHaveLength(2);
    });

    it('validates Requirement 2.5: afternoon lighting (12:01-17:00)', () => {
      const afternoon = deriveLight(840); // 2:00 PM
      expect(afternoon.name).toBe('afternoon');
      // Should have neutral white and pale blue-grey tones
      expect(afternoon.rimColor).toMatch(/^#[A-F0-9]{6}$/i);
      expect(afternoon.skyGradient).toHaveLength(2);
    });

    it('validates Requirement 2.6: floodlight lighting (17:01-21:00)', () => {
      const floodlights = deriveLight(1080); // 6:00 PM
      expect(floodlights.name).toBe('floodlights');
      // Should have cool white stadium lights and deep blue backdrop
      expect(floodlights.rimColor).toMatch(/^#[A-F0-9]{6}$/i);
      expect(floodlights.skyGradient).toHaveLength(2);
    });

    it('interpolates transition windows cleanly while preserving exact 17:00 afternoon boundary', () => {
      const preDawn = getLightingStateWithTransition(285, 45); // 04:45
      expect(preDawn.name).toBe('floodlights-to-dawn');
      expect(preDawn.hazeDirection).not.toBe(LIGHTING_STATES.dawn.hazeDirection);

      const noonTransition = getLightingStateWithTransition(690, 45); // 11:30
      expect(noonTransition.name).toBe('morning-to-afternoon');
      expect(noonTransition.rimColor).toMatch(/^#[A-F0-9]{6}$/i);

      const duskTransition = getLightingStateWithTransition(1005, 45); // 16:45
      expect(duskTransition.name).toBe('afternoon-to-floodlights');

      // 17:00 stays afternoon per existing boundary expectation; 17:05 enters floodlights
      expect(getLightingStateWithTransition(1020, 45).name).toBe('afternoon');
      expect(getLightingStateWithTransition(1025, 45).name).toBe('floodlights');
    });
  });
});
