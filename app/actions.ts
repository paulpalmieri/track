"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { refresh, revalidatePath } from "next/cache";
import { checkPassword, expectedSessionToken, isAuthConfigured, SESSION_COOKIE, SESSION_MAX_AGE } from "@/lib/auth";
import { requireSession } from "@/lib/request";
import {
  ConflictError,
  createWorkout,
  deleteExercise,
  deleteWeight,
  deleteWorkout,
  NotFoundError,
  updateExercise,
  updateWorkout,
  upsertWeight,
} from "@/lib/mutations";
import { exerciseUpdateSchema, formatZodError, weightSchema, workoutSchema } from "@/lib/validation";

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
