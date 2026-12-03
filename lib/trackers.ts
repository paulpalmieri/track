// Quick-counter trackers: each tap logs one timestamped event. Shared by client and server.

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
