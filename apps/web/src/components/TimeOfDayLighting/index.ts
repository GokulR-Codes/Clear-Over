/**
 * TimeOfDayLighting System
 * 
 * A React-based lighting system that provides atmospheric rendering
 * for the Clean Air Window visualization based on time of day.
 * 
 * @example
 * ```tsx
 * import { LightingProvider, useLighting } from '@/components/TimeOfDayLighting';
 * 
 * function App() {
 *   return (
 *     <LightingProvider>
 *       <YourComponent />
 *     </LightingProvider>
 *   );
 * }
 * 
 * function YourComponent() {
 *   const { currentLighting, setLightingByTime } = useLighting();
 *   // Use currentLighting.rimColor, ambientColor, skyGradient...
 * }
 * ```
 */

// Context and Provider
export { LightingProvider, LightingContext } from './LightingContext';
export type { LightingContextValue, LightingProviderProps } from './LightingContext';

// Hook
export { useLighting } from './useLighting';

// Lighting states and utilities
export {
  LIGHTING_STATES,
  LIGHTING_TIME_RANGES,
  getLightingStateFromTime,
  interpolateLightingStates,
} from './lightingStates';
export type { LightingState } from './lightingStates';

// CSS imports
import './TimeOfDayLighting.css';
