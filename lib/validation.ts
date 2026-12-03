import { z } from "zod";
import { EXERCISE_KINDS } from "./db/schema";
import { DATE_RE } from "./dates";
import { parseSetValue } from "./format";

const day = z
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
  date: day,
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
  date: day,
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
