import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { getDb } from "./db";
import { events, exercises, limits, moods, sets, settings, waists, weights, workouts, type Exercise } from "./db/schema";
import type { CounterKind, LimitPeriod, TrackerId } from "./trackers";
import { dayOf, zonedToUtc } from "./dates";
import type { MoodInput, WeightInput, WorkoutExerciseInput, WorkoutInput } from "./validation";

export class NotFoundError extends Error {}
export class ConflictError extends Error {}

/** Finds an exercise by id, or by case-insensitive name; creates it if the name is new. */
export async function resolveExercise(input: Pick<WorkoutExerciseInput, "id" | "name" | "kind">): Promise<Exercise> {
  const db = getDb();
  if (input.id !== undefined) {
    const [row] = await db.select().from(exercises).where(eq(exercises.id, input.id));
    if (!row) throw new NotFoundError(`Exercise ${input.id} not found`);
    return row;
  }
  const name = input.name!.trim();
  const [existing] = await db
    .select()
    .from(exercises)
    .where(sql`lower(${exercises.name}) = lower(${name})`);
  if (existing) {
    if (existing.archived) {
      await db.update(exercises).set({ archived: false }).where(eq(exercises.id, existing.id));
    }
    return existing;
  }
  const [created] = await db
    .insert(exercises)
    .values({ name, kind: input.kind ?? "reps" })
    .onConflictDoNothing()
    .returning();
  if (created) return created;
  // Lost a race with a concurrent insert of the same name.
  const [row] = await db.select().from(exercises).where(sql`lower(${exercises.name}) = lower(${name})`);
  return row;
}

async function buildSetRows(workoutId: number, input: WorkoutInput) {
  const rows: (typeof sets.$inferInsert)[] = [];
  let position = 0;
  for (const ex of input.exercises) {
    const exercise = await resolveExercise(ex);
    for (const value of ex.sets) {
      rows.push({ workoutId, exerciseId: exercise.id, position: position++, value });
    }
  }
  return rows;
}

export async function createWorkout(input: WorkoutInput): Promise<number> {
  const db = getDb();
  // Resolve exercises first so a bad exercise id doesn't leave an empty workout behind.
  for (const ex of input.exercises) await resolveExercise(ex);
  const [workout] = await db
    .insert(workouts)
    .values({ date: input.date, note: input.note })
    .returning({ id: workouts.id });
  try {
    await db.insert(sets).values(await buildSetRows(workout.id, input));
  } catch (err) {
    await db.delete(workouts).where(eq(workouts.id, workout.id));
    throw err;
  }
  return workout.id;
}

export async function updateWorkout(id: number, input: WorkoutInput): Promise<void> {
  const db = getDb();
  const [existing] = await db.select({ id: workouts.id }).from(workouts).where(eq(workouts.id, id));
  if (!existing) throw new NotFoundError(`Workout ${id} not found`);
  const rows = await buildSetRows(id, input);
  await db.update(workouts).set({ date: input.date, note: input.note }).where(eq(workouts.id, id));
  await db.delete(sets).where(eq(sets.workoutId, id));
  await db.insert(sets).values(rows);
}

export async function deleteWorkout(id: number): Promise<boolean> {
  const deleted = await getDb().delete(workouts).where(eq(workouts.id, id)).returning({ id: workouts.id });
  return deleted.length > 0;
}

export async function upsertWeight(input: WeightInput): Promise<void> {
  const kg = Math.round(input.kg * 100) / 100;
  await getDb()
    .insert(weights)
    .values({ date: input.date, kg })
    .onConflictDoUpdate({ target: weights.date, set: { kg } });
}

export async function deleteWeight(date: string): Promise<boolean> {
  const deleted = await getDb().delete(weights).where(eq(weights.date, date)).returning({ date: weights.date });
  return deleted.length > 0;
}

export async function updateExercise(id: number, patch: { name?: string; archived?: boolean }): Promise<void> {
  const db = getDb();
  if (patch.name) {
    const [clash] = await db
      .select({ id: exercises.id })
      .from(exercises)
      .where(and(sql`lower(${exercises.name}) = lower(${patch.name})`, sql`${exercises.id} <> ${id}`));
    if (clash) throw new ConflictError(`An exercise named "${patch.name}" already exists`);
  }
  const updated = await db.update(exercises).set(patch).where(eq(exercises.id, id)).returning({ id: exercises.id });
  if (!updated.length) throw new NotFoundError(`Exercise ${id} not found`);
}

/** Deletes an exercise only if no set references it. */
export async function deleteExercise(id: number): Promise<void> {
  const db = getDb();
  const [used] = await db.select({ id: sets.id }).from(sets).where(eq(sets.exerciseId, id)).limit(1);
  if (used) throw new ConflictError("Exercise has logged sets; archive it instead");
  const deleted = await db.delete(exercises).where(eq(exercises.id, id)).returning({ id: exercises.id });
  if (!deleted.length) throw new NotFoundError(`Exercise ${id} not found`);
}

// ---- Counters (cigarettes, pints, coffee) -------------------------------------------------

/** Inserts `count` identical events. Returns their ids. */
export async function addEvents(e: { kind: CounterKind; date: string; at: Date | null; count: number }): Promise<number[]> {
  const rows = Array.from({ length: e.count }, () => ({ kind: e.kind, date: e.date, at: e.at }));
  const inserted = await getDb().insert(events).values(rows).returning({ id: events.id });
  return inserted.map((r) => r.id);
}

/** Deletes one event and returns it (so the UI can offer Undo), or null if it did not exist. */
export async function deleteEvent(id: number): Promise<{ kind: CounterKind; date: string; at: Date | null } | null> {
  const [deleted] = await getDb()
    .delete(events)
    .where(eq(events.id, id))
    .returning({ kind: events.kind, date: events.date, at: events.at });
  return deleted ?? null;
}

export async function setTodayTrackers(ids: TrackerId[]): Promise<void> {
  await getDb()
    .insert(settings)
    .values({ key: "today", value: ids })
    .onConflictDoUpdate({ target: settings.key, set: { value: ids, updatedAt: sql`now()` } });
}

export async function setLimit(kind: CounterKind, period: LimitPeriod, max: number | null): Promise<void> {
  const db = getDb();
  if (max === null) {
    await db.delete(limits).where(eq(limits.kind, kind));
    return;
  }
  await db.insert(limits).values({ kind, period, max }).onConflictDoUpdate({ target: limits.kind, set: { period, max } });
}

// ---- Mood & waist ---------------------------------------------------------------------------

/** Upserts a day's check-in; fields left undefined keep their current value. */
export async function upsertMood(input: MoodInput): Promise<void> {
  const patch: Partial<typeof moods.$inferInsert> = { updatedAt: new Date() };
  if (input.mood !== undefined) patch.mood = input.mood;
  if (input.energy !== undefined) patch.energy = input.energy;
  if (input.note !== undefined) patch.note = input.note;
  await getDb()
    .insert(moods)
    .values({ date: input.date, mood: input.mood ?? null, energy: input.energy ?? null, note: input.note ?? null })
    .onConflictDoUpdate({ target: moods.date, set: patch });
}

export async function deleteMood(date: string): Promise<boolean> {
  const deleted = await getDb().delete(moods).where(eq(moods.date, date)).returning({ date: moods.date });
  return deleted.length > 0;
}

export async function upsertWaist(input: { date: string; cm: number }): Promise<void> {
  const cm = Math.round(input.cm * 10) / 10;
  await getDb().insert(waists).values({ date: input.date, cm }).onConflictDoUpdate({ target: waists.date, set: { cm } });
}

export async function deleteWaist(date: string): Promise<boolean> {
  const deleted = await getDb().delete(waists).where(eq(waists.date, date)).returning({ date: waists.date });
  return deleted.length > 0;
}

/** Turns API/form input into a stored (date, at) pair, interpreting local times in `timeZone`. */
export function resolveEventTime(
  input: { date?: string; time?: string; at?: string },
): { date: string; at: Date | null } {
  if (input.at) {
    const at = new Date(input.at);
    return { date: input.date ?? dayOf(at), at };
  }
  return { date: input.date!, at: input.time ? zonedToUtc(input.date!, input.time) : null };
}
