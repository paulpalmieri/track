import { revalidatePath } from "next/cache";
import { api, apiError, json } from "@/lib/api";
import { deleteMood } from "@/lib/mutations";

export const DELETE = api<RouteContext<"/api/v1/mood/[date]">>(async (_req, ctx) => {
  const ok = await deleteMood((await ctx.params).date);
  revalidatePath("/", "layout");
  return ok ? json({ deleted: true }) : apiError(404, "No check-in for that date");
});
