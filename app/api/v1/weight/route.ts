import { revalidatePath } from "next/cache";
import { z } from "zod";
import { api, json, readJson } from "@/lib/api";
import { DATE_RE } from "@/lib/dates";
import { upsertWeight } from "@/lib/mutations";
import { listWeights } from "@/lib/queries";
import { weightSchema } from "@/lib/validation";

/** GET /api/v1/weight?from=YYYY-MM-DD&to=YYYY-MM-DD (oldest first) */
export const GET = api(async (req) => {
  const q = z
    .object({ from: z.string().regex(DATE_RE).optional(), to: z.string().regex(DATE_RE).optional() })
    .parse(Object.fromEntries(new URL(req.url).searchParams));
  return json({ weights: await listWeights(q) });
});

/** POST { date, kg } or { entries: [{ date, kg }, ...] }. Upserts: one entry per date. */
export const POST = api(async (req) => {
  const body = await readJson(req);
  const many = z.object({ entries: z.array(weightSchema).min(1).max(5000) }).safeParse(body);
  const entries = many.success ? many.data.entries : [weightSchema.parse(body)];
  for (const e of entries) await upsertWeight(e);
  revalidatePath("/", "layout");
  return json({ saved: entries.length }, 201);
});
