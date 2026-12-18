// packages/contracts/src/index.ts
// Shared HTTP and exposure engine types.
import { z } from 'zod';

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
// quick  = one PM2.5 value (the series value at session start) applied to the whole session. Matches the PDF concept numbers.
// hourly = per-minute midpoint integration over the linearly-interpolated hourly series. Required for scheduling gains.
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
  source: string; // human readable, e.g. "Synthetic demonstration profile"
  stationName: string | null;
  stationDistanceKm: number | null;
  observedAt: string | null; // ISO-8601 with offset
  fetchedAt: string; // ISO-8601 with offset
  version: number; // increments on every evidence update
  missing: string[]; // e.g. ["No on-site sensor", "No wind data"]
  notes: string[];
}

export interface ConcentrationSeries {
  groundId: string;
  date: string;
  points: ConcentrationPoint[];
  evidence: Evidence;
}

export interface MapFeatures { // schematic 0..100 space, north up, no tiles / no keys
  ground: { x: number; y: number };
  stations: { id: string; name: string; x: number; y: number }[];
  roads: { id: string; name: string; points: [number, number][] }[];
  sources: { id: string; label: string; x: number; y: number; kind: 'traffic' | 'burning' | 'construction' | 'industrial' }[];
  windFromDeg: number; // direction wind blows FROM, 0 = north
}

export interface Ground { id: string; name: string; description: string; lat: number; lon: number; map: MapFeatures }

/* ───────────── results ───────────── */
export interface ActivityResult {
  id: ActivityId; label: string; minutes: number; startMinute: number; endMinute: number;
  ventilationLpm: number; avgPm25: number; inhaledUg: number;
}
export interface TimelinePoint { minute: number; pm25: number; cumulativeUg: number } // every 5 min, plus session end
export interface ScenarioResult { id: ScenarioId; concentrationFactor: number; totalUg: number }

export interface SimulationResult {
  mode: EstimationMode;
  plan: Plan;
  startMinute: number; endMinute: number; totalMinutes: number;
  avgPm25: number; // headline "Estimated PM2.5" (quick: value at start; hourly: time-weighted mean)
  totalUg: number; // headline "Estimated inhaled mass"
  activities: ActivityResult[]; // in plan.order, zero-minute activities omitted
  timeline: TimelinePoint[];
  scenarios: ScenarioResult[]; // optimistic, nominal, pessimistic
  evidence: Evidence;
  warnings: string[];
}

export interface WindowResult {
  label: string; startMinute: number; pm25AtStart: number; totalUg: number;
  isLowest: boolean; vsLowestPct: number; // 0 for the lowest
}
export interface CompareResult {
  mode: EstimationMode; windows: WindowResult[]; lowestStartMinute: number;
  biggestSavingUg: number; biggestSavingPct: number; // worst window vs lowest window
}

export interface OptimizeResult {
  baseline: SimulationResult; recommended: SimulationResult; recommendedPlan: Plan;
  savedUg: number; savedPct: number;
  meaningful: boolean; // savedPct >= MEANINGFUL_SAVING_PCT
  reasons: string[]; // plain-language, honest ("Reordering alone saves 0.9%; moving 30 min earlier saves 6%")
  candidatesEvaluated: number;
  topAlternatives: { plan: Plan; totalUg: number }[]; // up to 5, best first, includes recommended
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

/* ───────────── engine function signatures (implemented by @cleanair/core) ─────────────
export function simulate(plan: Plan, series: ConcentrationSeries, mode: EstimationMode): SimulationResult;
export function compareWindows(plan: Plan, series: ConcentrationSeries, mode: EstimationMode, startMinutes?: number[]): CompareResult;
export function optimize(req: OptimizeRequest, series: ConcentrationSeries): OptimizeResult; // always hourly
export function evaluateAlerts(prev: { plan: Plan; series: ConcentrationSeries }, next: { plan: Plan; series: ConcentrationSeries }): Alert[];
export function buildBrief(result: SimulationResult, opt?: OptimizeResult): Brief; // deterministic template
export function defaultPlan(groundId: string, date: string): Plan;
export function roundHalfUp(x: number, decimals: number): number; // epsilon-safe
*/
export interface SeedEvent { kind: 'burning' | 'traffic' | 'construction'; startMinute: number; endMinute: number; addedPm25: number; label: string }

/* ───────────── request schemas (zod 3) ───────────── */
const minutesField = z.number().int().min(MIN_ACTIVITY_MIN).max(MAX_ACTIVITY_MIN).multipleOf(STEP_MIN);
const activityIdSchema = z.enum(ACTIVITY_IDS);

export const planSchema = z
  .object({
    groundId: z.string().min(1).max(40),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    startMinute: z.number().int().min(0).max(DAY_END_MINUTE).multipleOf(STEP_MIN),
    order: z.array(activityIdSchema).length(4).refine((a) => new Set(a).size === 4, 'order must contain each activity exactly once'),
    minutes: z.object({ warmup: minutesField, batting: minutesField, fielding: minutesField, running: minutesField }).strict(),
  })
  .strict()
  .refine((p) => p.startMinute + Object.values(p.minutes).reduce((s, m) => s + m, 0) <= DAY_END_MINUTE, {
    message: 'session must end by 24:00',
  });

export const modeSchema = z.enum(['quick', 'hourly']);
export const simulateRequestSchema = z.object({ plan: planSchema, mode: modeSchema }).strict();
export const compareRequestSchema = z.object({ plan: planSchema, mode: modeSchema, startMinutes: z.array(z.number().int().min(0).max(DAY_END_MINUTE)).max(48).optional() }).strict();
export const optimizeRequestSchema = z
  .object({
    plan: planSchema,
    objective: z.enum(['order', 'order-and-start']),
    keepWarmupFirst: z.boolean(),
    search: z.object({ earliestStartMinute: z.number().int().min(0), latestStartMinute: z.number().int().max(DAY_END_MINUTE), stepMin: z.number().int().min(5).max(60) }).strict().optional(),
  })
  .strict();
export const savePlanRequestSchema = z.object({ plan: planSchema, mode: modeSchema, label: z.string().trim().max(60).optional() }).strict();

export type SimulateRequest = z.infer<typeof simulateRequestSchema>;
export type CompareRequest = z.infer<typeof compareRequestSchema>;
export type OptimizeRequest = z.infer<typeof optimizeRequestSchema>;
export type SavePlanRequest = z.infer<typeof savePlanRequestSchema>;

/* ───────────── HTTP API v1 (same-origin, served at /api/v1/*) ─────────────
GET  /api/v1/health                          -> { ok: true, contract: string, time: string }
GET  /api/v1/grounds                         -> Ground[]
GET  /api/v1/forecasts                       -> Day[] (forecast package)
GET  /api/v1/grounds/:id/forecast?date=YYYY-MM-DD -> historical prediction band or 404
GET  /api/v1/grounds/:id/series?date=YYYY-MM-DD -> ConcentrationSeries
POST /api/v1/simulate   SimulateRequest     -> SimulationResult
POST /api/v1/compare    CompareRequest      -> CompareResult
POST /api/v1/optimize   OptimizeRequest     -> OptimizeResult
POST /api/v1/brief      SimulateRequest     -> Brief
POST /api/v1/plans      SavePlanRequest     -> SavedPlan          (201)
GET  /api/v1/plans/:id                       -> SavedPlan
GET  /api/v1/alerts?groundId=ID              -> Alert[]            (newest first, max 20)
All errors: ApiError with HTTP 400/404/429/500. Success bodies are the bare payload. */
