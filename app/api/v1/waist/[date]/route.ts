import { revalidatePath } from "next/cache";
import { api, apiError, json } from "@/lib/api";
import { deleteWaist } from "@/lib/mutations";

export const DELETE = api<RouteContext<"/api/v1/waist/[date]">>(async (_req, ctx) => {
  const ok = await deleteWaist((await ctx.params).date);
  revalidatePath("/", "layout");
  return ok ? json({ deleted: true }) : apiError(404, "No entry for that date");
});
