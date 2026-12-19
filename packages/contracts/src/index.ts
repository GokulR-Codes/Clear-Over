// packages/contracts/src/index.ts
// Shared HTTP, exposure engine types, and request validation schemas.
import { z } from 'zod';
import {
  ACTIVITIES,
  ACTIVITY_IDS,
  ALTERNATIVE_ORDER,
  CONTRACT_VERSION,
  DAY_END_MINUTE,
  DEFAULT_ORDER,
  DEFAULT_START_MINUTE,
  MAX_ACTIVITY_MIN,
  MEANINGFUL_SAVING_PCT,
  MIN_ACTIVITY_MIN,
  SCENARIO_FACTORS,
  START_PRESETS,
  STEP_MIN,
} from './constants';

export * from './constants';
export {
  ACTIVITIES,
  ACTIVITY_IDS,
  ALTERNATIVE_ORDER,
  CONTRACT_VERSION,
  DAY_END_MINUTE,
  DEFAULT_ORDER,
  DEFAULT_START_MINUTE,
  MAX_ACTIVITY_MIN,
  MEANINGFUL_SAVING_PCT,
  MIN_ACTIVITY_MIN,
  SCENARIO_FACTORS,
  START_PRESETS,
  STEP_MIN,
};

/* ───────────── request schemas (zod 4) ───────────── */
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
