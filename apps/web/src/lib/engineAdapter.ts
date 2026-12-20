// Single integration seam for @cleanair/core.
import { roundHalfUp, type VenueAssessment } from '@cleanair/core';

export {
  simulate,
  valueAt,
  validatePlan,
  sessionMinutes,
  compareWindows,
  optimize,
  buildBrief,
  defaultPlan,
  formatClock,
  roundHalfUp,
  scalePlanToDuration,
  evaluateCityVenues,
  buildVenueAlert,
  findBestStartForVenue,
} from '@cleanair/core';

export const VENUE_TIE_MARGIN_UG = 1.5;
export const doseGap = (higher: VenueAssessment, lower: VenueAssessment) =>
  roundHalfUp(higher.totalUg - lower.totalUg, 1);
export const hasMeaningfulGap = (higher: VenueAssessment, lower: VenueAssessment) =>
  doseGap(higher, lower) >= VENUE_TIE_MARGIN_UG;
