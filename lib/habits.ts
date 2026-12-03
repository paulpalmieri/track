import "server-only";
import { addDays, startOfWeek } from "./dates";
import { countsByKind, getLimits, lastEventAt } from "./queries";
import { COUNTER_KINDS, COUNTERS, type CounterKind, type LimitPeriod } from "./trackers";

export type CounterSummary = {
  kind: CounterKind;
  today: number;
  week: number;
  /** Count for the headline period (the limit's period, else the tracker default). */
  current: number;
  period: LimitPeriod;
  limit?: number;
  lastAt: Date | null;
};

/** Today / this-week counts, limits and last timestamp for every counter. */
export async function getCounterSummaries(today: string): Promise<Record<CounterKind, CounterSummary>> {
  const weekStart = startOfWeek(today);
  const [day, week, limits, ...lasts] = await Promise.all([
    countsByKind(today, today),
    countsByKind(weekStart, addDays(weekStart, 6)),
    getLimits(),
    ...COUNTER_KINDS.map((k) => lastEventAt(k)),
  ]);
  return Object.fromEntries(
    COUNTER_KINDS.map((kind, i) => {
      const limit = limits[kind];
      const period = limit?.period ?? COUNTERS[kind].period;
      return [
        kind,
        {
          kind,
          today: day[kind],
          week: week[kind],
          current: period === "day" ? day[kind] : week[kind],
          period,
          limit: limit?.max,
          lastAt: lasts[i],
        },
      ];
    }),
  ) as Record<CounterKind, CounterSummary>;
}
