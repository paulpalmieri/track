import { sql } from "drizzle-orm";
import { COUNTER_KINDS, LIMIT_PERIODS } from "../trackers";
import {
  boolean,
  check,
  date,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

/** "reps" = bodyweight reps per set. "time" = seconds held per set. */
export const EXERCISE_KINDS = ["reps", "time"] as const;
export type ExerciseKind = (typeof EXERCISE_KINDS)[number];

export const exercises = pgTable(
  "exercises",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    kind: text("kind", { enum: EXERCISE_KINDS }).notNull(),
    archived: boolean("archived").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("exercises_name_lower_idx").on(sql`lower(${t.name})`)],
);

export const workouts = pgTable(
  "workouts",
  {
    id: serial("id").primaryKey(),
    /** Local calendar day the workout happened (YYYY-MM-DD). */
    date: date("date", { mode: "string" }).notNull(),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("workouts_date_idx").on(t.date)],
);

export const sets = pgTable(
  "sets",
  {
    id: serial("id").primaryKey(),
    workoutId: integer("workout_id")
      .notNull()
      .references(() => workouts.id, { onDelete: "cascade" }),
    exerciseId: integer("exercise_id")
      .notNull()
      .references(() => exercises.id, { onDelete: "restrict" }),
    /** Order of the set within the workout. */
    position: integer("position").notNull(),
    /** Reps for "reps" exercises, seconds for "time" exercises. */
    value: integer("value").notNull(),
  },
  (t) => [index("sets_workout_idx").on(t.workoutId), index("sets_exercise_idx").on(t.exerciseId)],
);

export const weights = pgTable("weights", {
  /** One entry per local day (YYYY-MM-DD). */
  date: date("date", { mode: "string" }).primaryKey(),
  kg: doublePrecision("kg").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** One row per tap on a quick counter (cigarette, pint, coffee). */
export const events = pgTable(
  "events",
  {
    id: serial("id").primaryKey(),
    kind: text("kind", { enum: COUNTER_KINDS }).notNull(),
    /** Local calendar day (YYYY-MM-DD), the unit for daily counts. */
    date: date("date", { mode: "string" }).notNull(),
    /** Exact time, when known. Backfilled entries without a time leave it null. */
    at: timestamp("at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("events_kind_date_idx").on(t.kind, t.date)],
);

/** Optional limit per counter, e.g. at most 15 cigarettes per day. */
export const limits = pgTable("limits", {
  kind: text("kind", { enum: COUNTER_KINDS }).primaryKey(),
  period: text("period", { enum: LIMIT_PERIODS }).notNull(),
  max: integer("max").notNull(),
});

/** Daily check-in, both ratings on a 1–5 scale. */
export const moods = pgTable(
  "moods",
  {
    date: date("date", { mode: "string" }).primaryKey(),
    mood: integer("mood"),
    energy: integer("energy"),
    note: text("note"),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check("moods_mood_range", sql`${t.mood} between 1 and 5`),
    check("moods_energy_range", sql`${t.energy} between 1 and 5`),
  ],
);

export const waists = pgTable("waists", {
  date: date("date", { mode: "string" }).primaryKey(),
  cm: doublePrecision("cm").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Small key/value app settings (e.g. which trackers appear on Today). */
export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Exercise = typeof exercises.$inferSelect;
export type Workout = typeof workouts.$inferSelect;
export type SetRow = typeof sets.$inferSelect;
export type WeightRow = typeof weights.$inferSelect;
export type EventRow = typeof events.$inferSelect;
export type MoodRow = typeof moods.$inferSelect;
