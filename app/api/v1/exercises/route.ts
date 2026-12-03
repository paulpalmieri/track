import { api, json, readJson } from "@/lib/api";
import { resolveExercise } from "@/lib/mutations";
import { listExercises } from "@/lib/queries";
import { exerciseSchema } from "@/lib/validation";

/** GET /api/v1/exercises?archived=1 — all exercises with stats (best set, sessions, last date). */
export const GET = api(async (req) => {
  const includeArchived = new URL(req.url).searchParams.get("archived") === "1";
  return json({ exercises: await listExercises({ includeArchived }) });
});

/** POST { name, kind } — returns the existing exercise if the name already exists (case-insensitive). */
export const POST = api(async (req) => {
  const input = exerciseSchema.parse(await readJson(req));
  return json({ exercise: await resolveExercise(input) }, 201);
});
