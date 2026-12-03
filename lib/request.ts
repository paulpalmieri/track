import "server-only";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { todayIn } from "./dates";
import { isValidSession, SESSION_COOKIE } from "./auth";

/** Today's date in Paris, computed per request (never baked into the static shell). */
export async function getToday(): Promise<string> {
  await io();
  return todayIn();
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
