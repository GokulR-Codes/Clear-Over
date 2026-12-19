/**
 * TimeOfDayLighting System
 * 
 * Defines lighting states for different times of day to create
 * atmospheric rendering in the Clean Air Window visualization.
 * 
 * Based on the Clear Over design spec:
 * - Dawn (05:00-08:00): Warm amber rim, cool sky
 * - Morning (08:01-12:00): Bright white, soft blue sky
 * - Afternoon (12:01-17:00): Neutral white, pale blue-grey
 * - Floodlights (17:01-21:00): Cool white, deep blue
 */

export interface LightingState {
  /** Name identifier for this lighting state */
  name: string;
  /** Rim light color (RGB hex) - highlights edges and contours */
  rimColor: string;
  /** Ambient light color (RGB hex) - overall scene illumination */
  ambientColor: string;
  /** Sky gradient colors [top, bottom] (RGB hex) - background atmosphere */
  skyGradient: [string, string];
  /** Shadow intensity (0-1) - 0 = no shadows, 1 = maximum shadows */
  shadowIntensity: number;
  /** Haze direction in degrees (wind from) - affects particle effects */
  hazeDirection: number;
}

/**
 * Predefined lighting states for different times of day
 * Colors and values match the Clear Over design specification
 */
export const LIGHTING_STATES: Record<'dawn' | 'morning' | 'afternoon' | 'floodlights', LightingState> = {
  dawn: {
    name: 'dawn',
    rimColor: '#FFB366', // Warm amber rim
    ambientColor: '#4A6B8A', // Cool sky
    skyGradient: ['#4A6B8A', '#FFB366'], // Cool sky to warm amber
    shadowIntensity: 0.7, // Long shadows
    hazeDirection: 90, // East wind (morning breeze)
  },
  morning: {
    name: 'morning',
    rimColor: '#F4F7F2', // Bright white
    ambientColor: '#87CEEB', // Soft blue sky
    skyGradient: ['#87CEEB', '#F4F7F2'], // Sky blue to bright white
    shadowIntensity: 0.3, // Short shadows
    hazeDirection: 120, // Southeast wind
  },
  afternoon: {
    name: 'afternoon',
    rimColor: '#FFFFFF', // Neutral white
    ambientColor: '#B0C4DE', // Pale blue-grey
    skyGradient: ['#B0C4DE', '#E8EDF5'], // Pale blue-grey to lighter
    shadowIntensity: 0.2, // Minimal shadows (high sun)
    hazeDirection: 180, // South wind
  },
  floodlights: {
    name: 'floodlights',
    rimColor: '#E0E8F0', // Cool white
    ambientColor: '#1B2838', // Deep blue
    skyGradient: ['#1B2838', '#2C4A5F'], // Deep blue to slightly lighter
    shadowIntensity: 0.6, // Stadium light shadows
    hazeDirection: 270, // West wind (evening)
  },
};

/**
 * Time ranges for each lighting state (in minutes from midnight)
 * Based on requirements:
 * - Dawn: 05:00-08:00 (300-480 minutes)
 * - Morning: 08:01-12:00 (481-720 minutes)
 * - Afternoon: 12:01-17:00 (721-1020 minutes)
 * - Floodlights: 17:01-21:00 (1021-1260 minutes)
 */
export const LIGHTING_TIME_RANGES = {
  dawn: { start: 300, end: 480 }, // 5:00 AM - 8:00 AM
  morning: { start: 481, end: 720 }, // 8:01 AM - 12:00 PM
  afternoon: { start: 721, end: 1020 }, // 12:01 PM - 5:00 PM
  floodlights: { start: 1021, end: 1260 }, // 5:01 PM - 9:00 PM
};

/**
 * Derives the appropriate lighting state based on time of day
 * 
 * @param startMinute - Time in minutes from midnight (0-1439)
 * @returns The lighting state for the given time
 */
export function getLightingStateFromTime(startMinute: number): LightingState {
  // Normalize to 0-1439 range
  const minute = ((startMinute % 1440) + 1440) % 1440;

  if (minute >= LIGHTING_TIME_RANGES.dawn.start && minute <= LIGHTING_TIME_RANGES.dawn.end) {
    return LIGHTING_STATES.dawn;
  }
  
  if (minute >= LIGHTING_TIME_RANGES.morning.start && minute <= LIGHTING_TIME_RANGES.morning.end) {
    return LIGHTING_STATES.morning;
  }
  
  if (minute >= LIGHTING_TIME_RANGES.afternoon.start && minute <= LIGHTING_TIME_RANGES.afternoon.end) {
    return LIGHTING_STATES.afternoon;
  }
  
  if (minute >= LIGHTING_TIME_RANGES.floodlights.start && minute < LIGHTING_TIME_RANGES.floodlights.end) {
    return LIGHTING_STATES.floodlights;
  }

  // Default to floodlights for night time (after 9 PM and before 5 AM)
  return LIGHTING_STATES.floodlights;
}

/**
 * Alias for getLightingStateFromTime for use across the application.
 * This is the main function requested in the requirements.
 * 
 * @param startMinute - Time in minutes from midnight (0-1439)
 * @returns The lighting state for the given time
 */
export const deriveLight = getLightingStateFromTime;

/**
 * Interpolates between two lighting states based on a progress value.
 * Useful for smooth transitions between adjacent time-of-day states.
 * 
 * @param from - Starting lighting state
 * @param to - Ending lighting state
 * @param progress - Interpolation progress (0-1)
 * @returns Interpolated lighting state
 */
export function interpolateLightingStates(
  from: LightingState,
  to: LightingState,
  progress: number
): LightingState {
  const clampedProgress = Math.max(0, Math.min(1, progress));
  
  const interpolateColor = (color1: string, color2: string, t: number): string => {
    const r1 = parseInt(color1.slice(1, 3), 16);
    const g1 = parseInt(color1.slice(3, 5), 16);
    const b1 = parseInt(color1.slice(5, 7), 16);
    
    const r2 = parseInt(color2.slice(1, 3), 16);
    const g2 = parseInt(color2.slice(3, 5), 16);
    const b2 = parseInt(color2.slice(5, 7), 16);
    
    const r = Math.round(r1 + (r2 - r1) * t);
    const g = Math.round(g1 + (g2 - g1) * t);
    const b = Math.round(b1 + (b2 - b1) * t);
    
    return `#${r.toString(16).padStart(2, '0').toUpperCase()}${g.toString(16).padStart(2, '0').toUpperCase()}${b.toString(16).padStart(2, '0').toUpperCase()}`;
  };

  const interpolateNumber = (n1: number, n2: number, t: number): number => {
    return n1 + (n2 - n1) * t;
  };

  return {
    name: `${from.name}-to-${to.name}`,
    rimColor: interpolateColor(from.rimColor, to.rimColor, clampedProgress),
    ambientColor: interpolateColor(from.ambientColor, to.ambientColor, clampedProgress),
    skyGradient: [
      interpolateColor(from.skyGradient[0], to.skyGradient[0], clampedProgress),
      interpolateColor(from.skyGradient[1], to.skyGradient[1], clampedProgress),
    ],
    shadowIntensity: interpolateNumber(from.shadowIntensity, to.shadowIntensity, clampedProgress),
    hazeDirection: interpolateNumber(from.hazeDirection, to.hazeDirection, clampedProgress),
  };
}

/**
 * Gets the lighting state with smooth interpolation between adjacent states.
 * This provides gradual transitions during the last/first 15 minutes of each period.
 * 
 * @param startMinute - Time in minutes from midnight (0-1439)
 * @param transitionMinutes - Minutes over which to interpolate (default: 15)
 * @returns The lighting state, potentially interpolated
 */
export function getLightingStateWithTransition(
  startMinute: number,
  transitionMinutes: number = 15
): LightingState {
  // Normalize to 0-1439 range
  const minute = ((startMinute % 1440) + 1440) % 1440;
  
  // Helper to check if we're in a transition window
  const getTransitionProgress = (rangeEnd: number, rangeStart: number): number | null => {
    // Check if we're in the transition window before the end of a range
    if (minute >= rangeEnd - transitionMinutes && minute < rangeEnd) {
      return (minute - (rangeEnd - transitionMinutes)) / transitionMinutes;
    }
    // Check if we're in the transition window at the start of a range
    if (minute >= rangeStart && minute < rangeStart + transitionMinutes) {
      return (minute - rangeStart) / transitionMinutes;
    }
    return null;
  };

  // Check floodlights → dawn transition (pre-dawn)
  if (transitionMinutes > 0 && minute >= LIGHTING_TIME_RANGES.dawn.start - transitionMinutes && minute < LIGHTING_TIME_RANGES.dawn.start) {
    const preDawnProgress = (minute - (LIGHTING_TIME_RANGES.dawn.start - transitionMinutes)) / transitionMinutes;
    return interpolateLightingStates(LIGHTING_STATES.floodlights, LIGHTING_STATES.dawn, preDawnProgress);
  }

  // Check dawn → morning transition
  let progress = getTransitionProgress(LIGHTING_TIME_RANGES.dawn.end, LIGHTING_TIME_RANGES.dawn.end);
  if (progress !== null && minute >= LIGHTING_TIME_RANGES.dawn.end - transitionMinutes && minute <= LIGHTING_TIME_RANGES.dawn.end) {
    return interpolateLightingStates(LIGHTING_STATES.dawn, LIGHTING_STATES.morning, progress);
  }

  // Check morning → afternoon transition
  progress = getTransitionProgress(LIGHTING_TIME_RANGES.morning.end, LIGHTING_TIME_RANGES.morning.end);
  if (progress !== null && minute >= LIGHTING_TIME_RANGES.morning.end - transitionMinutes && minute <= LIGHTING_TIME_RANGES.morning.end) {
    return interpolateLightingStates(LIGHTING_STATES.morning, LIGHTING_STATES.afternoon, progress);
  }

  // Check afternoon → floodlights transition (keep exact 17:00 = afternoon boundary)
  progress = getTransitionProgress(LIGHTING_TIME_RANGES.afternoon.end, LIGHTING_TIME_RANGES.afternoon.end);
  if (progress !== null && minute >= LIGHTING_TIME_RANGES.afternoon.end - transitionMinutes && minute < LIGHTING_TIME_RANGES.afternoon.end) {
    return interpolateLightingStates(LIGHTING_STATES.afternoon, LIGHTING_STATES.floodlights, progress);
  }

  // No transition, return the base state
  return getLightingStateFromTime(startMinute);
}
