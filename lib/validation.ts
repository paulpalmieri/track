import { z } from "zod";
import { EXERCISE_KINDS } from "./db/schema";
import { COUNTER_KINDS, LIMIT_PERIODS } from "./trackers";
import { DATE_RE } from "./dates";
import { parseSetValue } from "./format";

export const daySchema = z
  .string()
  .regex(DATE_RE, "Expected a date as YYYY-MM-DD")
  .refine((d) => {
    const t = new Date(`${d}T00:00:00Z`);
    return !Number.isNaN(t.getTime()) && t.toISOString().startsWith(d);
  }, "Not a valid calendar date");

const setValue = z
  .union([z.number(), z.string()])
  .transform((v, ctx) => {
    const parsed = parseSetValue(v);
    if (parsed === null) {
      ctx.addIssue({ code: "custom", message: `Invalid set value: ${JSON.stringify(v)}` });
      return z.NEVER;
    }
    return parsed;
  });

export const workoutExerciseSchema = z
  .object({
    id: z.number().int().positive().optional(),
    name: z.string().trim().min(1).max(80).optional(),
    kind: z.enum(EXERCISE_KINDS).optional(),
    sets: z.array(setValue).min(1, "Each exercise needs at least one set").max(50),
  })
  .refine((e) => e.id !== undefined || e.name !== undefined, "Exercise needs an id or a name");

export const workoutSchema = z.object({
  date: daySchema,
  note: z
    .string()
    .trim()
    .max(2000)
    .nullish()
    .transform((v) => v || null),
  exercises: z.array(workoutExerciseSchema).min(1, "Add at least one exercise").max(30),
});

export type WorkoutInput = z.infer<typeof workoutSchema>;
export type WorkoutExerciseInput = z.infer<typeof workoutExerciseSchema>;

export const weightSchema = z.object({
  date: daySchema,
  kg: z.coerce.number().positive().max(400),
});
export type WeightInput = z.infer<typeof weightSchema>;

export const exerciseSchema = z.object({
  name: z.string().trim().min(1).max(80),
  kind: z.enum(EXERCISE_KINDS).default("reps"),
});

export const exerciseUpdateSchema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  archived: z.boolean().optional(),
});

export function formatZodError(error: z.ZodError): string {
  return error.issues
    .map((i) => (i.path.length ? `${i.path.join(".")}: ${i.message}` : i.message))
    .join("; ");
}

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Expected a time as HH:MM");

/**
 * Counter events. Give `date` (local day) and optionally `time` (local HH:MM), or an exact ISO `at`.
 * `count` logs several identical events at once ("3 pints last night").
 */
export const eventSchema = z
  .object({
    kind: z.enum(COUNTER_KINDS),
    date: daySchema.optional(),
    time: time.optional(),
    at: z.iso.datetime({ offset: true }).optional(),
    count: z.number().int().min(1).max(100).default(1),
  })
  .refine((e) => e.date || e.at, "Provide a date (YYYY-MM-DD) or an exact `at` timestamp")
  .refine((e) => !(e.time && e.at), "Use either `time` or `at`, not both");
export type EventInput = z.infer<typeof eventSchema>;

export const limitSchema = z.object({
  kind: z.enum(COUNTER_KINDS),
  period: z.enum(LIMIT_PERIODS),
  /** null removes the limit. */
  max: z.number().int().min(0).max(1000).nullable(),
});

const rating = z.number().int().min(1).max(5);
export const moodSchema = z
  .object({
    date: daySchema,
    mood: rating.nullish(),
    energy: rating.nullish(),
    note: z
      .string()
      .trim()
      .max(2000)
      .nullish()
      .transform((v) => (v === undefined ? undefined : v || null)),
  })
  .refine((m) => m.mood != null || m.energy != null || m.note, "Provide mood, energy or a note");
export type MoodInput = z.infer<typeof moodSchema>;

export const waistSchema = z.object({
  date: daySchema,
  cm: z.coerce.number().positive().max(300),
});
