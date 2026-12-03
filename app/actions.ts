"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { refresh, revalidatePath } from "next/cache";
import { checkPassword, expectedSessionToken, isAuthConfigured, SESSION_COOKIE, SESSION_MAX_AGE } from "@/lib/auth";
import { getToday, requireSession } from "@/lib/request";
import { timeOf } from "@/lib/dates";
import { isCounterKind, isTrackerId, LIMIT_PERIODS, TRACKER_IDS, type CounterKind, type LimitPeriod, type TrackerId } from "@/lib/trackers";
import { getTodayTrackers } from "@/lib/queries";
import {
  addEvents,
  ConflictError,
  createWorkout,
  deleteEvent,
  deleteMood,
  deleteWaist,
  setTodayTrackers,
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
import { daySchema, exerciseUpdateSchema, formatZodError, moodSchema, waistSchema, weightSchema, workoutSchema } from "@/lib/validation";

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
  redirect(idField ? `/workouts/${id}` : dayHref(parsed.data.date, await getToday()));
}

export async function removeWorkout(formData: FormData): Promise<void> {
  await requireSession();
  await deleteWorkout(Number(formData.get("id")));
  revalidatePath("/", "layout");
  const date = daySchema.safeParse(formData.get("date"));
  redirect(date.success ? dayHref(date.data, await getToday()) : "/");
}

/** Today screen URL for a given day. */
function dayHref(date: string, today: string): string {
  return date === today ? "/" : `/?date=${date}`;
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

export type LogResult = { id: number; time: string | null } | { error: string };

/** One tap = one event. Today it gets the current time; on a past day it has no time. */
export async function logEvent(kind: CounterKind, date?: string): Promise<LogResult> {
  await requireSession();
  if (!isCounterKind(kind)) return { error: "Unknown tracker" };
  const today = await getToday();
  const day = daySchema.safeParse(date ?? today);
  if (!day.success || day.data > today) return { error: "Invalid date" };
  const at = day.data === today ? new Date() : null;
  const [id] = await addEvents({ kind, date: day.data, at, count: 1 });
  revalidatePath("/", "layout");
  return { id, time: at ? timeOf(at) : null };
}

export async function undoEvent(id: number): Promise<void> {
  await requireSession();
  await deleteEvent(id);
  revalidatePath("/", "layout");
}

export type DeletedEvent = { kind: CounterKind; date: string; at: string | null };

/** Deletes one event and returns it so the UI can offer Undo. */
export async function removeEvent(id: number): Promise<DeletedEvent | null> {
  await requireSession();
  const e = await deleteEvent(id);
  revalidatePath("/", "layout");
  return e && { kind: e.kind, date: e.date, at: e.at?.toISOString() ?? null };
}

export async function restoreEvent(e: DeletedEvent): Promise<void> {
  await requireSession();
  const date = daySchema.safeParse(e.date);
  if (!isCounterKind(e.kind) || !date.success) return;
  const at = e.at ? new Date(e.at) : null;
  await addEvents({ kind: e.kind, date: date.data, at: at && !isNaN(at.getTime()) ? at : null, count: 1 });
  revalidatePath("/", "layout");
}

/** Show or hide a tracker on Today. Order always follows TRACKER_IDS. */
export async function setTrackerVisible(id: TrackerId, visible: boolean): Promise<void> {
  await requireSession();
  if (!isTrackerId(id)) return;
  const current = new Set(await getTodayTrackers());
  if (visible) current.add(id);
  else current.delete(id);
  await setTodayTrackers(TRACKER_IDS.filter((t) => current.has(t)));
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
