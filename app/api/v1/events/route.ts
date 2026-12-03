import { revalidatePath } from "next/cache";
import { z } from "zod";
import { api, apiTimeZone, json, readJson, isBulk } from "@/lib/api";
import { DATE_RE } from "@/lib/dates";
import { addEvents, resolveEventTime } from "@/lib/mutations";
import { countsByDay, listEvents } from "@/lib/queries";
import { COUNTER_KINDS } from "@/lib/trackers";
import { eventSchema } from "@/lib/validation";

const listQuery = z.object({
  kind: z.enum(COUNTER_KINDS).optional(),
  from: z.string().regex(DATE_RE).optional(),
  to: z.string().regex(DATE_RE).optional(),
  limit: z.coerce.number().int().min(1).max(5000).default(500),
  daily: z.enum(["1"]).optional(),
});

/**
 * GET /api/v1/events?kind=cigarette&from=&to=&limit=   newest first
 * GET /api/v1/events?kind=cigarette&from=&to=&daily=1  per-day counts instead of raw events
 */
export const GET = api(async (req) => {
  const q = listQuery.parse(Object.fromEntries(new URL(req.url).searchParams));
  if (q.daily) {
    if (!q.kind || !q.from || !q.to) return json({ error: "daily=1 needs kind, from and to" }, 400);
    return json({ days: await countsByDay(q.kind, q.from, q.to) });
  }
  return json({ events: await listEvents(q) });
});

/**
 * POST /api/v1/events
 * { kind: "cigarette"|"pint"|"coffee", date: "YYYY-MM-DD", time?: "HH:MM", count?: n }  (local time, APP_TIMEZONE)
 * or { kind, at: ISO-8601 with offset, count? }. Also accepts { events: [...] }.
 */
export const POST = api(async (req) => {
  const body = await readJson(req);
  // A body with `events` is a bulk request; validating it as such makes errors point at the bad item.
  const bulk = isBulk(body, "events");
  const inputs = bulk ? z.object({ events: z.array(eventSchema).min(1).max(1000) }).parse(body).events : [eventSchema.parse(body)];
  const tz = apiTimeZone();
  const ids: number[] = [];
  for (const input of inputs) {
    const { date, at } = resolveEventTime(input, tz);
    ids.push(...(await addEvents({ kind: input.kind, date, at, count: input.count })));
  }
  revalidatePath("/", "layout");
  return json({ created: ids.length, ids }, 201);
});
