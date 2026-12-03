import { revalidatePath } from "next/cache";
import { z } from "zod";
import { api, json, readJson } from "@/lib/api";
import { DATE_RE } from "@/lib/dates";
import { upsertMood } from "@/lib/mutations";
import { listMoods } from "@/lib/queries";
import { moodSchema } from "@/lib/validation";

export const GET = api(async (req) => {
  const q = z
    .object({ from: z.string().regex(DATE_RE).optional(), to: z.string().regex(DATE_RE).optional() })
    .parse(Object.fromEntries(new URL(req.url).searchParams));
  return json({ moods: await listMoods(q) });
});

/** POST { date, mood?: 1-5|null, energy?: 1-5|null, note?: string|null }. Upsert; omitted fields are kept. */
export const POST = api(async (req) => {
  const input = moodSchema.parse(await readJson(req));
  await upsertMood(input);
  revalidatePath("/", "layout");
  return json({ saved: true }, 201);
});
