import { revalidatePath } from "next/cache";
import { api, apiError, json, parseId, readJson } from "@/lib/api";
import { deleteWorkout, updateWorkout } from "@/lib/mutations";
import { getWorkout } from "@/lib/queries";
import { workoutSchema } from "@/lib/validation";

type Ctx = RouteContext<"/api/v1/workouts/[id]">;

export const GET = api<Ctx>(async (_req, ctx) => {
  const workout = await getWorkout(parseId((await ctx.params).id));
  return workout ? json({ workout }) : apiError(404, "Workout not found");
});

/** PUT replaces the whole workout (date, note and all exercises/sets). */
export const PUT = api<Ctx>(async (req, ctx) => {
  const id = parseId((await ctx.params).id);
  await updateWorkout(id, workoutSchema.parse(await readJson(req)));
  revalidatePath("/", "layout");
  return json({ workout: await getWorkout(id) });
});

export const DELETE = api<Ctx>(async (_req, ctx) => {
  const ok = await deleteWorkout(parseId((await ctx.params).id));
  revalidatePath("/", "layout");
  return ok ? json({ deleted: true }) : apiError(404, "Workout not found");
});
