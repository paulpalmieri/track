import { revalidatePath } from "next/cache";
import { api, json, readJson } from "@/lib/api";
import { setLimit } from "@/lib/mutations";
import { getLimits } from "@/lib/queries";
import { limitSchema } from "@/lib/validation";

export const GET = api(async () => json({ limits: await getLimits() }));

/** PUT { kind, period: "day"|"week", max: number | null }  (null removes the limit) */
export const PUT = api(async (req) => {
  const { kind, period, max } = limitSchema.parse(await readJson(req));
  await setLimit(kind, period, max);
  revalidatePath("/", "layout");
  return json({ limits: await getLimits() });
});
