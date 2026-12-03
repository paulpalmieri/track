import "server-only";
import { neon } from "@neondatabase/serverless";
import { drizzle as drizzleNeon } from "drizzle-orm/neon-http";
import { drizzle as drizzlePg } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

function createDb() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  // Neon (production on Vercel): HTTP driver, no connection pooling needed.
  // Anything else (local Postgres): regular TCP driver.
  if (url.includes("neon.tech")) {
    return drizzleNeon(neon(url), { schema });
  }
  return drizzlePg(postgres(url, { max: 5 }), { schema }) as unknown as ReturnType<
    typeof drizzleNeon<typeof schema>
  >;
}

type Db = ReturnType<typeof createDb>;
const globalForDb = globalThis as unknown as { __trackDb?: Db };

export function getDb(): Db {
  globalForDb.__trackDb ??= createDb();
  return globalForDb.__trackDb;
}

export { schema };
