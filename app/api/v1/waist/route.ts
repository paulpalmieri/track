import { revalidatePath } from "next/cache";
import { z } from "zod";
import { api, json, readJson, isBulk } from "@/lib/api";
import { DATE_RE } from "@/lib/dates";
import { upsertWaist } from "@/lib/mutations";
import { listWaists } from "@/lib/queries";
import { waistSchema } from "@/lib/validation";

export const GET = api(async (req) => {
  const q = z
    .object({ from: z.string().regex(DATE_RE).optional(), to: z.string().regex(DATE_RE).optional() })
    .parse(Object.fromEntries(new URL(req.url).searchParams));
  return json({ waists: await listWaists(q) });
});

/** POST { date, cm } or { entries: [{ date, cm }] }. Upsert per date. */
export const POST = api(async (req) => {
  const body = await readJson(req);
  // A body with `entries` is a bulk request; validating it as such makes errors point at the bad item.
  const bulk = isBulk(body, "entries");
  const entries = bulk ? z.object({ entries: z.array(waistSchema).min(1).max(5000) }).parse(body).entries : [waistSchema.parse(body)];
  for (const e of entries) await upsertWaist(e);
  revalidatePath("/", "layout");
  return json({ saved: entries.length }, 201);
});
