import React, { createContext, useState, useCallback, useMemo, ReactNode } from 'react';
import { LightingState, LIGHTING_STATES, getLightingStateWithTransition } from './lightingStates';

export interface LightingContextValue {
  /** Current lighting state */
  currentLighting: LightingState;
  /** Set lighting state directly by name */
  setLightingByName: (name: keyof typeof LIGHTING_STATES) => void;
  /** Set lighting state based on time of day (minutes from midnight) */
  setLightingByTime: (startMinute: number) => void;
  /** Set lighting state directly */
  setLighting: (lighting: LightingState) => void;
}

export const LightingContext = createContext<LightingContextValue | undefined>(undefined);

export interface LightingProviderProps {
  /** Initial lighting state (defaults to morning) */
  initialLighting?: LightingState;
  startMinute?: number;
  /** Child components */
  children: ReactNode;
}

/**
 * Provider component for the TimeOfDayLighting system
 * 
 * Manages lighting state and provides methods to update it based on
 * time of day or direct selection.
 */
export function LightingProvider({ initialLighting, startMinute, children }: LightingProviderProps) {
  const [currentLighting, setCurrentLighting] = useState<LightingState>(
    initialLighting ?? LIGHTING_STATES.morning
  );

  const setLightingByName = useCallback((name: keyof typeof LIGHTING_STATES) => {
    const lighting = LIGHTING_STATES[name];
    if (lighting) {
      setCurrentLighting(lighting);
    } else {
      console.warn(`Lighting state "${name}" not found. Available states:`, Object.keys(LIGHTING_STATES));
    }
  }, []);

  const setLightingByTime = useCallback((startMinute: number) => {
    // Validate input
    if (typeof startMinute !== 'number' || isNaN(startMinute)) {
      console.error('Invalid startMinute value. Expected a number.');
      return;
    }

    const lighting = getLightingStateWithTransition(startMinute, 45);
    setCurrentLighting(lighting);
  }, []);

  const setLighting = useCallback((lighting: LightingState) => {
    // Validate lighting state structure
    if (!lighting || typeof lighting !== 'object') {
      console.error('Invalid lighting state. Expected a LightingState object.');
      return;
    }

    if (!lighting.name || !lighting.rimColor || !lighting.ambientColor || !lighting.skyGradient) {
      console.error('Invalid lighting state structure. Missing required properties.');
      return;
    }

    setCurrentLighting(lighting);
  }, []);

  const derivedLighting = useMemo(
    () => (startMinute === undefined ? currentLighting : getLightingStateWithTransition(startMinute, 45)),
    [startMinute, currentLighting],
  );

  const value = useMemo<LightingContextValue>(
    () => ({
      currentLighting: derivedLighting,
      setLightingByName,
      setLightingByTime,
      setLighting,
    }),
    [derivedLighting, setLightingByName, setLightingByTime, setLighting],
  );

  return (
    <LightingContext.Provider value={value}>
      {children}
    </LightingContext.Provider>
  );
}

/**
 * Hook to access the lighting context
 * 
 * Must be used within a LightingProvider component.
 * 
 * @throws Error if used outside of LightingProvider
 * @returns The lighting context value with current state and update methods
 * 
 * @example
 * ```tsx
 * function MyComponent() {
 *   const { currentLighting, setLightingByTime } = useLighting();
 *   
 *   useEffect(() => {
 *     // Set lighting based on current time
 *     const now = new Date();
 *     const minutes = now.getHours() * 60 + now.getMinutes();
 *     setLightingByTime(minutes);
 *   }, []);
 *   
 *   return <div style={{ backgroundColor: currentLighting.ambientColor }}>...</div>;
 * }
 * ```
 */
export function useLighting(): LightingContextValue {
  const context = React.useContext(LightingContext);
  
  if (context === undefined) {
    throw new Error('useLighting must be used within a LightingProvider');
  }
  
  return context;
}
