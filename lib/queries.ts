import "server-only";
import { connection } from "next/server";
import { and, asc, desc, eq, gte, inArray, lte, sql } from "drizzle-orm";
import { getDb } from "./db";
import { events, exercises, limits, moods, sets, settings, waists, weights, workouts, type Exercise, type ExerciseKind } from "./db/schema";
import { COUNTER_KINDS, DEFAULT_TODAY_TRACKERS, isTrackerId, type CounterKind, type LimitPeriod, type TrackerId } from "./trackers";

export type WorkoutExercise = { exerciseId: number; name: string; kind: ExerciseKind; sets: number[] };
export type WorkoutDetail = { id: number; date: string; note: string | null; exercises: WorkoutExercise[] };

async function attachSets(rows: { id: number; date: string; note: string | null }[]): Promise<WorkoutDetail[]> {
  if (!rows.length) return [];
  const setRows = await getDb()
    .select({
      workoutId: sets.workoutId,
      exerciseId: sets.exerciseId,
      value: sets.value,
      name: exercises.name,
      kind: exercises.kind,
    })
    .from(sets)
    .innerJoin(exercises, eq(exercises.id, sets.exerciseId))
    .where(inArray(sets.workoutId, rows.map((r) => r.id)))
    .orderBy(asc(sets.workoutId), asc(sets.position));

  const byWorkout = new Map<number, WorkoutExercise[]>();
  for (const s of setRows) {
    const list = byWorkout.get(s.workoutId) ?? [];
    // Consecutive sets of the same exercise are grouped together.
    const last = list[list.length - 1];
    if (last && last.exerciseId === s.exerciseId) last.sets.push(s.value);
    else list.push({ exerciseId: s.exerciseId, name: s.name, kind: s.kind, sets: [s.value] });
    byWorkout.set(s.workoutId, list);
  }
  return rows.map((r) => ({ ...r, exercises: byWorkout.get(r.id) ?? [] }));
}

export async function listWorkouts(opts: { from?: string; to?: string; limit?: number; offset?: number } = {}) {
  await connection(); // DB reads only happen at request time, never during the build
  const conds = [];
  if (opts.from) conds.push(gte(workouts.date, opts.from));
  if (opts.to) conds.push(lte(workouts.date, opts.to));
  const rows = await getDb()
    .select({ id: workouts.id, date: workouts.date, note: workouts.note })
    .from(workouts)
    .where(conds.length ? and(...conds) : undefined)
    .orderBy(desc(workouts.date), desc(workouts.id))
    .limit(opts.limit ?? 50)
    .offset(opts.offset ?? 0);
  return attachSets(rows);
}

export async function countWorkouts(): Promise<number> {
  await connection(); // DB reads only happen at request time, never during the build
  const [row] = await getDb().select({ n: sql<number>`count(*)::int` }).from(workouts);
  return row.n;
}

export async function getWorkout(id: number): Promise<WorkoutDetail | null> {
  await connection(); // DB reads only happen at request time, never during the build
  const rows = await getDb()
    .select({ id: workouts.id, date: workouts.date, note: workouts.note })
    .from(workouts)
    .where(eq(workouts.id, id));
  const [detail] = await attachSets(rows);
  return detail ?? null;
}

/** Sets logged per day in [from, to]. */
export async function activityByDay(from: string, to: string) {
  await connection(); // DB reads only happen at request time, never during the build
  return getDb()
    .select({
      date: workouts.date,
      sets: sql<number>`count(${sets.id})::int`,
      workouts: sql<number>`count(distinct ${workouts.id})::int`,
    })
    .from(workouts)
    .leftJoin(sets, eq(sets.workoutId, workouts.id))
    .where(and(gte(workouts.date, from), lte(workouts.date, to)))
    .groupBy(workouts.date);
}

export type ExerciseSummary = Exercise & {
  sessions: number;
  totalSets: number;
  best: number | null;
  lastDate: string | null;
};

export async function listExercises(opts: { includeArchived?: boolean } = {}): Promise<ExerciseSummary[]> {
  await connection(); // DB reads only happen at request time, never during the build
  const stats = getDb()
    .select({
      exerciseId: sets.exerciseId,
      sessions: sql<number>`count(distinct ${sets.workoutId})::int`.as("sessions"),
      totalSets: sql<number>`count(*)::int`.as("total_sets"),
      best: sql<number>`max(${sets.value})::int`.as("best"),
      lastDate: sql<string>`max(${workouts.date})::text`.as("last_date"),
    })
    .from(sets)
    .innerJoin(workouts, eq(workouts.id, sets.workoutId))
    .groupBy(sets.exerciseId)
    .as("stats");

  const rows = await getDb()
    .select({
      exercise: exercises,
      sessions: stats.sessions,
      totalSets: stats.totalSets,
      best: stats.best,
      lastDate: stats.lastDate,
    })
    .from(exercises)
    .leftJoin(stats, eq(stats.exerciseId, exercises.id))
    .where(opts.includeArchived ? undefined : eq(exercises.archived, false))
    .orderBy(sql`${stats.lastDate} desc nulls last`, asc(exercises.name));

  return rows.map((r) => ({
    ...r.exercise,
    sessions: r.sessions ?? 0,
    totalSets: r.totalSets ?? 0,
    best: r.best ?? null,
    lastDate: r.lastDate ?? null,
  }));
}

export async function getExercise(id: number): Promise<Exercise | null> {
  await connection(); // DB reads only happen at request time, never during the build
  const [row] = await getDb().select().from(exercises).where(eq(exercises.id, id));
  return row ?? null;
}

export type ExerciseSession = { workoutId: number; date: string; sets: number[]; best: number; total: number };

/** Every session of one exercise, oldest first. */
export async function exerciseHistory(exerciseId: number): Promise<ExerciseSession[]> {
  await connection(); // DB reads only happen at request time, never during the build
  const rows = await getDb()
    .select({ workoutId: sets.workoutId, date: workouts.date, value: sets.value })
    .from(sets)
    .innerJoin(workouts, eq(workouts.id, sets.workoutId))
    .where(eq(sets.exerciseId, exerciseId))
    .orderBy(asc(workouts.date), asc(workouts.id), asc(sets.position));

  const sessions: ExerciseSession[] = [];
  for (const r of rows) {
    let s = sessions[sessions.length - 1];
    if (!s || s.workoutId !== r.workoutId) {
      s = { workoutId: r.workoutId, date: r.date, sets: [], best: 0, total: 0 };
      sessions.push(s);
    }
    s.sets.push(r.value);
    s.best = Math.max(s.best, r.value);
    s.total += r.value;
  }
  return sessions;
}

/** For each exercise, the sets from the most recent session (used to prefill the log form). */
export async function lastSetsByExercise(): Promise<Record<number, { date: string; sets: number[] }>> {
  await connection(); // DB reads only happen at request time, never during the build
  const latest = getDb()
    .selectDistinctOn([sets.exerciseId], { exerciseId: sets.exerciseId, workoutId: sets.workoutId })
    .from(sets)
    .innerJoin(workouts, eq(workouts.id, sets.workoutId))
    .orderBy(sets.exerciseId, desc(workouts.date), desc(workouts.id))
    .as("latest");

  const rows = await getDb()
    .select({ exerciseId: sets.exerciseId, value: sets.value, date: workouts.date })
    .from(sets)
    .innerJoin(latest, and(eq(latest.exerciseId, sets.exerciseId), eq(latest.workoutId, sets.workoutId)))
    .innerJoin(workouts, eq(workouts.id, sets.workoutId))
    .orderBy(asc(sets.position));

  const out: Record<number, { date: string; sets: number[] }> = {};
  for (const r of rows) {
    out[r.exerciseId] ??= { date: r.date, sets: [] };
    out[r.exerciseId].sets.push(r.value);
  }
  return out;
}

export async function listWeights(opts: { from?: string; to?: string } = {}) {
  await connection(); // DB reads only happen at request time, never during the build
  const conds = [];
  if (opts.from) conds.push(gte(weights.date, opts.from));
  if (opts.to) conds.push(lte(weights.date, opts.to));
  return getDb()
    .select({ date: weights.date, kg: weights.kg })
    .from(weights)
    .where(conds.length ? and(...conds) : undefined)
    .orderBy(asc(weights.date));
}

// ---- Counters --------------------------------------------------------------------------------

export async function countsByDay(kind: CounterKind, from: string, to: string) {
  await connection();
  return getDb()
    .select({ date: events.date, count: sql<number>`count(*)::int` })
    .from(events)
    .where(and(eq(events.kind, kind), gte(events.date, from), lte(events.date, to)))
    .groupBy(events.date)
    .orderBy(asc(events.date));
}

/** Count per counter kind for days in [from, to]. */
export async function countsByKind(from: string, to: string): Promise<Record<CounterKind, number>> {
  await connection();
  const rows = await getDb()
    .select({ kind: events.kind, count: sql<number>`count(*)::int` })
    .from(events)
    .where(and(gte(events.date, from), lte(events.date, to)))
    .groupBy(events.kind);
  const out = Object.fromEntries(COUNTER_KINDS.map((k) => [k, 0])) as Record<CounterKind, number>;
  for (const r of rows) out[r.kind] = r.count;
  return out;
}

export async function listEvents(opts: { kind?: CounterKind; from?: string; to?: string; limit?: number }) {
  await connection();
  const conds = [];
  if (opts.kind) conds.push(eq(events.kind, opts.kind));
  if (opts.from) conds.push(gte(events.date, opts.from));
  if (opts.to) conds.push(lte(events.date, opts.to));
  return getDb()
    .select({ id: events.id, kind: events.kind, date: events.date, at: events.at })
    .from(events)
    .where(conds.length ? and(...conds) : undefined)
    .orderBy(desc(events.date), sql`${events.at} desc nulls last`, desc(events.id))
    .limit(opts.limit ?? 500);
}

export async function lastEventAt(kind: CounterKind): Promise<Date | null> {
  await connection();
  const [row] = await getDb()
    .select({ at: events.at })
    .from(events)
    .where(and(eq(events.kind, kind), sql`${events.at} is not null`))
    .orderBy(desc(events.at))
    .limit(1);
  return row?.at ?? null;
}

/** Timestamps (only events with a known time) since `from`, for the time-of-day chart. */
export async function eventTimes(kind: CounterKind, from: string): Promise<Date[]> {
  await connection();
  const rows = await getDb()
    .select({ at: events.at })
    .from(events)
    .where(and(eq(events.kind, kind), gte(events.date, from), sql`${events.at} is not null`));
  return rows.map((r) => r.at!);
}

export async function getLimits(): Promise<Partial<Record<CounterKind, { period: LimitPeriod; max: number }>>> {
  await connection();
  const rows = await getDb().select().from(limits);
  return Object.fromEntries(rows.map((r) => [r.kind, { period: r.period, max: r.max }]));
}

// ---- Mood & waist ----------------------------------------------------------------------------

export async function listMoods(opts: { from?: string; to?: string } = {}) {
  await connection();
  const conds = [];
  if (opts.from) conds.push(gte(moods.date, opts.from));
  if (opts.to) conds.push(lte(moods.date, opts.to));
  return getDb()
    .select({ date: moods.date, mood: moods.mood, energy: moods.energy, note: moods.note })
    .from(moods)
    .where(conds.length ? and(...conds) : undefined)
    .orderBy(asc(moods.date));
}

export async function getMood(date: string) {
  await connection();
  const [row] = await getDb()
    .select({ date: moods.date, mood: moods.mood, energy: moods.energy, note: moods.note })
    .from(moods)
    .where(eq(moods.date, date));
  return row ?? null;
}

export async function listWaists(opts: { from?: string; to?: string } = {}) {
  await connection();
  const conds = [];
  if (opts.from) conds.push(gte(waists.date, opts.from));
  if (opts.to) conds.push(lte(waists.date, opts.to));
  return getDb()
    .select({ date: waists.date, cm: waists.cm })
    .from(waists)
    .where(conds.length ? and(...conds) : undefined)
    .orderBy(asc(waists.date));
}

// ---- Settings --------------------------------------------------------------------------------

/** Trackers shown on Today, in order. */
export async function getTodayTrackers(): Promise<TrackerId[]> {
  await connection();
  const [row] = await getDb().select({ value: settings.value }).from(settings).where(eq(settings.key, "today"));
  if (!row || !Array.isArray(row.value)) return DEFAULT_TODAY_TRACKERS;
  return row.value.filter(isTrackerId);
}
