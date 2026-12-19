import { useContext } from 'react';
import { LightingContext, LightingContextValue } from './LightingContext';

/**
 * Custom hook to access the lighting context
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
 *   }, [setLightingByTime]);
 *   
 *   return <div style={{ color: currentLighting.rimColor }}>...</div>;
 * }
 * ```
 */
export function useLighting(): LightingContextValue {
  const context = useContext(LightingContext);
  
  if (context === undefined) {
    throw new Error('useLighting must be used within a LightingProvider');
  }
  
  return context;
}
