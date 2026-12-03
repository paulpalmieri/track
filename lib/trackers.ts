// Tracker registry, shared by client and server.

import type { IconName } from "@/components/icons";

/** Everything the app can track. The owner picks which ones appear on Today (Settings). */
export const TRACKER_IDS = ["cigarette", "coffee", "workout", "pint", "weight", "waist", "mood"] as const;
export type TrackerId = (typeof TRACKER_IDS)[number];

export const TRACKERS: Record<TrackerId, { id: TrackerId; label: string; icon: IconName; hint: string }> = {
  cigarette: { id: "cigarette", label: "Cigarettes", icon: "cigarette", hint: "Tap to count one" },
  coffee: { id: "coffee", label: "Coffee", icon: "coffee", hint: "Tap to count one" },
  workout: { id: "workout", label: "Workout", icon: "dumbbell", hint: "Exercises and sets" },
  pint: { id: "pint", label: "Pints", icon: "pint", hint: "Tap to count one" },
  weight: { id: "weight", label: "Weight", icon: "scale", hint: "Once a day, kg" },
  waist: { id: "waist", label: "Waist", icon: "ruler", hint: "Once a day, cm" },
  mood: { id: "mood", label: "Mood", icon: "smile", hint: "Mood and energy, 1–5" },
};

export const DEFAULT_TODAY_TRACKERS: TrackerId[] = ["cigarette", "coffee", "workout"];

export function isTrackerId(v: unknown): v is TrackerId {
  return typeof v === "string" && (TRACKER_IDS as readonly string[]).includes(v);
}

// Counters: each tap logs one event.

export const COUNTER_KINDS = ["cigarette", "pint", "coffee"] as const;
export type CounterKind = (typeof COUNTER_KINDS)[number];

export const LIMIT_PERIODS = ["day", "week"] as const;
export type LimitPeriod = (typeof LIMIT_PERIODS)[number];

export type CounterConfig = {
  kind: CounterKind;
  label: string;
  singular: string;
  plural: string;
  /** Default period for a new limit and for the headline number. */
  period: LimitPeriod;
  /** Activity grid palette: warm for habits you probably want less of. */
  palette: "orange" | "brown";
};

export const COUNTERS: Record<CounterKind, CounterConfig> = {
  cigarette: { kind: "cigarette", label: "Cigarette", singular: "cigarette", plural: "cigarettes", period: "day", palette: "orange" },
  pint: { kind: "pint", label: "Pint", singular: "pint", plural: "pints", period: "week", palette: "orange" },
  coffee: { kind: "coffee", label: "Coffee", singular: "coffee", plural: "coffees", period: "day", palette: "brown" },
};

export function isCounterKind(v: unknown): v is CounterKind {
  return typeof v === "string" && (COUNTER_KINDS as readonly string[]).includes(v);
}

export function pluralize(n: number, c: CounterConfig): string {
  return `${n} ${n === 1 ? c.singular : c.plural}`;
}

export const MOOD_LABELS = ["Awful", "Bad", "Okay", "Good", "Great"] as const;
export const ENERGY_LABELS = ["Drained", "Low", "Okay", "Good", "Energized"] as const;
