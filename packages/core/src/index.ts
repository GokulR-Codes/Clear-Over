export { EngineError } from './errors';
export type { EngineErrorCode } from './errors';
export { roundHalfUp } from './round';
export { formatClock, sessionMinutes } from './time';
export { valueAt, validateSeries } from './series';
export { simulate, validatePlan } from './simulate';
export { compareWindows } from './compare';
export { optimize } from './optimize';
export { defaultPlan } from './plan';
export { evaluateAlerts } from './alerts';
export { buildBrief } from './brief';
export {
  HIGH_DOSE_BENCHMARK_UG,
  scalePlanToDuration,
  classifySafety,
  evaluateCityVenues,
  buildVenueAlert,
  findBestStartForVenue,
} from './safety';
export type { SafetyTier, VenueAssessment, VenueAlert, VenueInput, VenueBestTime } from './safety';
