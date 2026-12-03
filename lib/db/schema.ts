import { sql } from "drizzle-orm";
import {
  boolean,
  date,
  doublePrecision,
  index,
  integer,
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

export type Exercise = typeof exercises.$inferSelect;
export type Workout = typeof workouts.$inferSelect;
export type SetRow = typeof sets.$inferSelect;
export type WeightRow = typeof weights.$inferSelect;
