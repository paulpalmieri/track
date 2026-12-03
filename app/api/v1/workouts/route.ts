import { revalidatePath } from "next/cache";
import { z } from "zod";
import { api, json, readJson, isBulk } from "@/lib/api";
import { DATE_RE } from "@/lib/dates";
import { createWorkout } from "@/lib/mutations";
import { getWorkout, listWorkouts } from "@/lib/queries";
import { workoutSchema } from "@/lib/validation";

const listQuery = z.object({
  from: z.string().regex(DATE_RE).optional(),
  to: z.string().regex(DATE_RE).optional(),
  limit: z.coerce.number().int().min(1).max(500).default(50),
  offset: z.coerce.number().int().min(0).default(0),
});

/** GET /api/v1/workouts?from=YYYY-MM-DD&to=YYYY-MM-DD&limit=50&offset=0 (newest first) */
export const GET = api(async (req) => {
  const q = listQuery.parse(Object.fromEntries(new URL(req.url).searchParams));
  return json({ workouts: await listWorkouts(q) });
});

/**
 * POST /api/v1/workouts
 * Body: a workout, or { "workouts": [workout, ...] } to import several at once.
 * workout = { date, note?, exercises: [{ name | id, kind?: "reps"|"time", sets: [20, 18] | ["1:30", 60] }] }
 */
export const POST = api(async (req) => {
  const body = await readJson(req);
  // A body with `workouts` is a bulk request; validating it as such makes errors point at the bad item.
  const bulk = isBulk(body, "workouts");
  const inputs = bulk ? z.object({ workouts: z.array(workoutSchema).min(1).max(500) }).parse(body).workouts : [workoutSchema.parse(body)];
  const created = [];
  for (const input of inputs) {
    const id = await createWorkout(input);
    created.push(await getWorkout(id));
  }
  revalidatePath("/", "layout");
  return json(bulk ? { workouts: created } : { workout: created[0] }, 201);
});
