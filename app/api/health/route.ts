import { sql } from "drizzle-orm";
import { connection } from "next/server";
import { getDb } from "@/lib/db";

/**
 * GET /api/health: public deployment check. Reports which settings are present (booleans only,
 * never values) and whether the database answers and has been migrated.
 */
export async function GET() {
  await connection(); // always run at request time, never at build time
  const config = {
    database: Boolean(process.env.DATABASE_URL),
    appPassword: Boolean(process.env.APP_PASSWORD),
    apiToken: Boolean(process.env.API_TOKEN),
  };
  let db: "ok" | "unreachable" | "not-migrated" | "not-configured" = "not-configured";
  if (config.database) {
    try {
      await getDb().execute(sql`select 1 from workouts limit 1`);
      db = "ok";
    } catch (err) {
      db = /relation .* does not exist/i.test(String((err as { cause?: unknown }).cause ?? err)) ? "not-migrated" : "unreachable";
    }
  }
  const ok = db === "ok" && config.appPassword && config.apiToken;
  return Response.json({ ok, db, config }, { status: ok ? 200 : 503, headers: { "Cache-Control": "no-store" } });
}
