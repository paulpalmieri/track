import "server-only";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { isValidTimeZone, todayIn } from "./dates";
import { isValidSession, SESSION_COOKIE } from "./auth";

export const TZ_COOKIE = "track_tz";

/** Browser timezone (synced to a cookie by <TimeZoneSync/>), else APP_TIMEZONE, else UTC. */
export async function getTimeZone(): Promise<string> {
  const fromCookie = (await cookies()).get(TZ_COOKIE)?.value;
  if (isValidTimeZone(fromCookie)) return fromCookie;
  if (isValidTimeZone(process.env.APP_TIMEZONE)) return process.env.APP_TIMEZONE;
  return "UTC";
}

export async function getToday(): Promise<string> {
  const tz = await getTimeZone();
  await io(); // "today" must be computed per request, never baked into the static shell
  return todayIn(tz);
}

/** Server Actions re-check the session themselves instead of trusting the proxy alone. */
export async function requireSession(): Promise<void> {
  const value = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!(await isValidSession(value))) redirect("/login");
}

/** Current time for "time since" displays, read at request time. */
export async function getNow(): Promise<number> {
  await io();
  return Date.now();
}
