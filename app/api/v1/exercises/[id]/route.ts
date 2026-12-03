import { revalidatePath } from "next/cache";
import { api, apiError, json, parseId, readJson } from "@/lib/api";
import { deleteExercise, updateExercise } from "@/lib/mutations";
import { exerciseHistory, getExercise } from "@/lib/queries";
import { exerciseUpdateSchema } from "@/lib/validation";

type Ctx = RouteContext<"/api/v1/exercises/[id]">;

/** GET — the exercise plus every session (date, sets, best, total), oldest first. */
export const GET = api<Ctx>(async (_req, ctx) => {
  const id = parseId((await ctx.params).id);
  const exercise = await getExercise(id);
  if (!exercise) return apiError(404, "Exercise not found");
  return json({ exercise, sessions: await exerciseHistory(id) });
});

/** PATCH { name?, archived? } */
export const PATCH = api<Ctx>(async (req, ctx) => {
  const id = parseId((await ctx.params).id);
  await updateExercise(id, exerciseUpdateSchema.parse(await readJson(req)));
  revalidatePath("/", "layout");
  return json({ exercise: await getExercise(id) });
});

/** DELETE — only allowed when no sets reference the exercise (otherwise archive it). */
export const DELETE = api<Ctx>(async (_req, ctx) => {
  await deleteExercise(parseId((await ctx.params).id));
  revalidatePath("/", "layout");
  return json({ deleted: true });
});
