// Pure domain constants and TypeScript interfaces (zero runtime dependencies).

export const CONTRACT_VERSION = '1.0.0';

/* ───────────── constants ───────────── */
export const ACTIVITY_IDS = ['warmup', 'batting', 'fielding', 'running'] as const;
export type ActivityId = (typeof ACTIVITY_IDS)[number];

export interface ActivityDef {
  id: ActivityId;
  label: string;
  ventilationLpm: number; // illustrative litres/min
  defaultMinutes: number;
  pinnedFirst: boolean; // warm-up stays first when keepWarmupFirst=true
}

export const ACTIVITIES: readonly ActivityDef[] = [
  { id: 'warmup', label: 'Warm-up', ventilationLpm: 20, defaultMinutes: 15, pinnedFirst: true },
  { id: 'batting', label: 'Batting', ventilationLpm: 35, defaultMinutes: 45, pinnedFirst: false },
  { id: 'fielding', label: 'Fielding', ventilationLpm: 45, defaultMinutes: 30, pinnedFirst: false },
  { id: 'running', label: 'Running drills', ventilationLpm: 65, defaultMinutes: 30, pinnedFirst: false },
] as const;

export const MIN_ACTIVITY_MIN = 0;
export const MAX_ACTIVITY_MIN = 90;
export const STEP_MIN = 5;
export const DAY_END_MINUTE = 1440; // a session must end at or before 24:00
export const START_PRESETS = [
  { label: '6 AM', minute: 360 },
  { label: '10 AM', minute: 600 },
  { label: '2 PM', minute: 840 },
  { label: '6 PM', minute: 1080 },
] as const;
export const DEFAULT_START_MINUTE = 840; // 2 PM
export const DEFAULT_ORDER: ActivityId[] = ['warmup', 'running', 'batting', 'fielding']; // "Conventional"
export const ALTERNATIVE_ORDER: ActivityId[] = ['warmup', 'batting', 'running', 'fielding'];
export const SCENARIO_FACTORS = { optimistic: 0.8, nominal: 1.0, pessimistic: 1.3 } as const;
export type ScenarioId = keyof typeof SCENARIO_FACTORS;
export const MEANINGFUL_SAVING_PCT = 2.0; // below this, optimizer says "no meaningful gain"

/* ───────────── domain types ───────────── */
export type EstimationMode = 'quick' | 'hourly';
export type EvidenceQuality = 'simulated' | 'sensor-near' | 'sensor-far' | 'unknown';

export type Minutes = Record<ActivityId, number>;

export interface Plan {
  groundId: string;
  date: string; // YYYY-MM-DD, local date (Asia/Kolkata). Never parse with new Date().
  startMinute: number; // minutes since local midnight, multiple of 5
  order: ActivityId[]; // each activity exactly once (zero-minute activities allowed)
  minutes: Minutes; // 0..90, step 5
}

export interface ConcentrationPoint { minute: number; pm25: number } // series has 25 points: minute 0,60,...,1440

export interface Evidence {
  quality: EvidenceQuality;
  sourceKind: 'synthetic' | 'openaq' | 'cams' | 'manual';
  source: string;
  stationName: string | null;
  stationDistanceKm: number | null;
  observedAt: string | null;
  fetchedAt: string;
  version: number;
  missing: string[];
  notes: string[];
}

export interface ConcentrationSeries {
  groundId: string;
  date: string;
  points: ConcentrationPoint[];
  evidence: Evidence;
}

export interface MapFeatures {
  ground: { x: number; y: number };
  stations: { id: string; name: string; x: number; y: number }[];
  roads: { id: string; name: string; points: [number, number][] }[];
  sources: { id: string; label: string; x: number; y: number; kind: 'traffic' | 'burning' | 'construction' | 'industrial' }[];
  windFromDeg: number;
}

export interface Ground { id: string; name: string; description: string; lat: number; lon: number; map: MapFeatures }

/* ───────────── results ───────────── */
export interface ActivityResult {
  id: ActivityId; label: string; minutes: number; startMinute: number; endMinute: number;
  ventilationLpm: number; avgPm25: number; inhaledUg: number;
}
export interface TimelinePoint { minute: number; pm25: number; cumulativeUg: number }
export interface ScenarioResult { id: ScenarioId; concentrationFactor: number; totalUg: number }

export interface SimulationResult {
  mode: EstimationMode;
  plan: Plan;
  startMinute: number; endMinute: number; totalMinutes: number;
  avgPm25: number;
  totalUg: number;
  activities: ActivityResult[];
  timeline: TimelinePoint[];
  scenarios: ScenarioResult[];
  evidence: Evidence;
  warnings: string[];
}

export interface WindowResult {
  label: string; startMinute: number; pm25AtStart: number; totalUg: number;
  isLowest: boolean; vsLowestPct: number;
}
export interface CompareResult {
  mode: EstimationMode; windows: WindowResult[]; lowestStartMinute: number;
  biggestSavingUg: number; biggestSavingPct: number;
}

export interface OptimizeResult {
  baseline: SimulationResult; recommended: SimulationResult; recommendedPlan: Plan;
  savedUg: number; savedPct: number;
  meaningful: boolean;
  reasons: string[];
  candidatesEvaluated: number;
  topAlternatives: { plan: Plan; totalUg: number }[];
}

export interface Alert {
  id: string; groundId: string; severity: 'info' | 'watch' | 'change';
  title: string; message: string; createdAt: string;
  evidenceVersionFrom: number; evidenceVersionTo: number;
  before: { bestStartMinute: number; totalUg: number };
  after: { bestStartMinute: number; totalUg: number };
}

export interface SavedPlan { id: string; plan: Plan; mode: EstimationMode; label: string | null; totalUgAtSave: number; createdAt: string }

export interface Brief { headline: string; bullets: string[]; caveat: string; generatedBy: 'template' | 'bedrock' }

export interface ApiError { error: { code: 'VALIDATION' | 'NOT_FOUND' | 'RATE_LIMIT' | 'INTERNAL'; message: string; details?: unknown } }

export interface SeedEvent { kind: 'burning' | 'traffic' | 'construction'; startMinute: number; endMinute: number; addedPm25: number; label: string }
