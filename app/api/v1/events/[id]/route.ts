import { revalidatePath } from "next/cache";
import { api, apiError, json, parseId } from "@/lib/api";
import { deleteEvent } from "@/lib/mutations";

export const DELETE = api<RouteContext<"/api/v1/events/[id]">>(async (_req, ctx) => {
  const ok = (await deleteEvent(parseId((await ctx.params).id))) !== null;
  revalidatePath("/", "layout");
  return ok ? json({ deleted: true }) : apiError(404, "Event not found");
});
