"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { refresh, revalidatePath } from "next/cache";
import { checkPassword, expectedSessionToken, isAuthConfigured, SESSION_COOKIE, SESSION_MAX_AGE } from "@/lib/auth";
import { getTimeZone, getToday, requireSession } from "@/lib/request";
import { timeOf } from "@/lib/dates";
import { isCounterKind, LIMIT_PERIODS, type CounterKind, type LimitPeriod } from "@/lib/trackers";
import {
  addEvents,
  ConflictError,
  createWorkout,
  deleteEvent,
  deleteMood,
  deleteWaist,
  resolveEventTime,
  setLimit,
  upsertMood,
  upsertWaist,
  deleteExercise,
  deleteWeight,
  deleteWorkout,
  NotFoundError,
  updateExercise,
  updateWorkout,
  upsertWeight,
} from "@/lib/mutations";
import { eventSchema, exerciseUpdateSchema, formatZodError, moodSchema, waistSchema, weightSchema, workoutSchema } from "@/lib/validation";

export type ActionState = { error?: string; ok?: boolean } | null;

function safeNext(next: unknown): string {
  return typeof next === "string" && next.startsWith("/") && !next.startsWith("//") ? next : "/";
}

export async function login(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (!isAuthConfigured()) return { error: "APP_PASSWORD is not configured on the server." };
  const password = String(formData.get("password") ?? "");
  if (!(await checkPassword(password))) return { error: "Incorrect password." };
  (await cookies()).set(SESSION_COOKIE, (await expectedSessionToken())!, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
  redirect(safeNext(formData.get("next")));
}

export async function logout(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/login");
}

function errorMessage(err: unknown): string {
  if (err instanceof NotFoundError || err instanceof ConflictError) return err.message;
  console.error(err);
  return "Something went wrong. Please try again.";
}

/** Workout form submits its state as JSON in a single "payload" field. */
export async function saveWorkout(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireSession();
  let raw: unknown;
  try {
    raw = JSON.parse(String(formData.get("payload") ?? ""));
  } catch {
    return { error: "Invalid form data." };
  }
  const parsed = workoutSchema.safeParse(raw);
  if (!parsed.success) return { error: formatZodError(parsed.error) };

  const idField = formData.get("id");
  let id: number;
  try {
    if (idField) {
      id = Number(idField);
      await updateWorkout(id, parsed.data);
    } else {
      id = await createWorkout(parsed.data);
    }
  } catch (err) {
    return { error: errorMessage(err) };
  }
  revalidatePath("/", "layout");
  redirect(idField ? `/workouts/${id}` : `/?saved=${id}`);
}

export async function removeWorkout(formData: FormData): Promise<void> {
  await requireSession();
  await deleteWorkout(Number(formData.get("id")));
  revalidatePath("/", "layout");
  redirect("/workouts");
}

export async function saveWeight(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireSession();
  const parsed = weightSchema.safeParse({
    date: formData.get("date"),
    kg: String(formData.get("kg") ?? "").replace(",", "."),
  });
  if (!parsed.success) return { error: formatZodError(parsed.error) };
  await upsertWeight(parsed.data);
  refresh();
  return { ok: true };
}

export async function removeWeight(formData: FormData): Promise<void> {
  await requireSession();
  await deleteWeight(String(formData.get("date")));
  refresh();
}

export async function editExercise(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireSession();
  const id = Number(formData.get("id"));
  const parsed = exerciseUpdateSchema.safeParse({
    name: formData.get("name") ?? undefined,
    archived: formData.has("archived") ? formData.get("archived") === "true" : undefined,
  });
  if (!parsed.success) return { error: formatZodError(parsed.error) };
  try {
    await updateExercise(id, parsed.data);
  } catch (err) {
    return { error: errorMessage(err) };
  }
  refresh();
  return { ok: true };
}

export async function removeExercise(formData: FormData): Promise<void> {
  await requireSession();
  await deleteExercise(Number(formData.get("id")));
  revalidatePath("/", "layout");
  redirect("/exercises");
}

// ---- Counters ------------------------------------------------------------------------------

export type LogResult = { id: number; time: string } | { error: string };

/** One-tap log: one event, now. */
export async function logEvent(kind: CounterKind): Promise<LogResult> {
  await requireSession();
  if (!isCounterKind(kind)) return { error: "Unknown tracker" };
  const [tz, today] = await Promise.all([getTimeZone(), getToday()]);
  const at = new Date();
  const [id] = await addEvents({ kind, date: today, at, count: 1 });
  revalidatePath("/", "layout");
  return { id, time: timeOf(at, tz) };
}

export async function undoEvent(id: number): Promise<void> {
  await requireSession();
  await deleteEvent(id);
  revalidatePath("/", "layout");
}

/** Backfill form: date, optional time, count. */
export async function addPastEvents(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireSession();
  const parsed = eventSchema.safeParse({
    kind: formData.get("kind"),
    date: formData.get("date") || undefined,
    time: formData.get("time") || undefined,
    count: Number(formData.get("count") || 1),
  });
  if (!parsed.success) return { error: formatZodError(parsed.error) };
  const { date, at } = resolveEventTime(parsed.data, await getTimeZone());
  await addEvents({ kind: parsed.data.kind, date, at, count: parsed.data.count });
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function removeEvent(formData: FormData): Promise<void> {
  await requireSession();
  await deleteEvent(Number(formData.get("id")));
  revalidatePath("/", "layout");
}

export async function saveLimit(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireSession();
  const kind = formData.get("kind");
  const period = formData.get("period");
  const rawMax = String(formData.get("max") ?? "").trim();
  if (!isCounterKind(kind) || !LIMIT_PERIODS.includes(period as LimitPeriod)) return { error: "Invalid limit" };
  const max = rawMax === "" ? null : Number(rawMax);
  if (max !== null && (!Number.isInteger(max) || max < 0 || max > 1000)) return { error: "Limit must be a whole number" };
  await setLimit(kind, period as LimitPeriod, max);
  revalidatePath("/", "layout");
  return { ok: true };
}

// ---- Mood & waist --------------------------------------------------------------------------

/** Saves part of a day's check-in (only the fields given). */
export async function saveMood(input: { date: string; mood?: number | null; energy?: number | null; note?: string | null }): Promise<ActionState> {
  await requireSession();
  const parsed = moodSchema.safeParse(input);
  if (!parsed.success) return { error: formatZodError(parsed.error) };
  await upsertMood(parsed.data);
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function removeMood(formData: FormData): Promise<void> {
  await requireSession();
  await deleteMood(String(formData.get("date")));
  revalidatePath("/", "layout");
}

export async function saveWaist(_prev: ActionState, formData: FormData): Promise<ActionState> {
  await requireSession();
  const parsed = waistSchema.safeParse({
    date: formData.get("date"),
    cm: String(formData.get("cm") ?? "").replace(",", "."),
  });
  if (!parsed.success) return { error: formatZodError(parsed.error) };
  await upsertWaist(parsed.data);
  refresh();
  return { ok: true };
}

export async function removeWaist(formData: FormData): Promise<void> {
  await requireSession();
  await deleteWaist(String(formData.get("date")));
  refresh();
}
