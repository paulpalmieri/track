import { revalidatePath } from "next/cache";
import { api, apiError, json } from "@/lib/api";
import { deleteWeight } from "@/lib/mutations";

export const DELETE = api<RouteContext<"/api/v1/weight/[date]">>(async (_req, ctx) => {
  const ok = await deleteWeight((await ctx.params).date);
  revalidatePath("/", "layout");
  return ok ? json({ deleted: true }) : apiError(404, "No entry for that date");
});
