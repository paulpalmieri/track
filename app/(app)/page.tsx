import { Suspense } from "react";
import { Skeleton } from "@/components/ui";
import { TodayView, type CounterInfo } from "@/components/today";
import { addDays, DATE_RE, startOfWeek } from "@/lib/dates";
import { formatSets } from "@/lib/format";
import { getCounterSummaries } from "@/lib/habits";
import { activityByDay, getMood, getTodayTrackers, listEvents, listWaists, listWeights, listWorkouts } from "@/lib/queries";
import { getNow, getToday } from "@/lib/request";
import { COUNTER_KINDS, type CounterKind } from "@/lib/trackers";
import { PageTransition, Reveal } from "@/components/transitions";

export default function TodayPage({ searchParams }: PageProps<"/">) {
  return (
    <PageTransition>
      <Suspense fallback={<TodaySkeleton />}>
        <Today searchParams={searchParams} />
      </Suspense>
    </PageTransition>
  );
}

async function Today({ searchParams }: { searchParams: PageProps<"/">["searchParams"] }) {
  const [sp, today, trackers] = await Promise.all([searchParams, getToday(), getTodayTrackers()]);
  const date = typeof sp.date === "string" && DATE_RE.test(sp.date) && sp.date <= today ? sp.date : today;
  const has = (id: string) => trackers.some((t) => t === id);
  const weekStart = startOfWeek(date);
  const yearBefore = addDays(date, -365);

  const [summaries, events, workouts, week, weights, waists, mood, now] = await Promise.all([
    getCounterSummaries(date),
    listEvents({ from: date, to: date, limit: 1000 }),
    has("workout") ? listWorkouts({ from: date, to: date }) : [],
    has("workout") ? activityByDay(weekStart, addDays(weekStart, 6)) : [],
    has("weight") ? listWeights({ from: yearBefore, to: date }) : [],
    has("waist") ? listWaists({ from: yearBefore, to: date }) : [],
    has("mood") ? getMood(date) : null,
    getNow(),
  ]);

  const counters = Object.fromEntries(
    COUNTER_KINDS.map((k) => {
      const s = summaries[k];
      return [k, { day: s.today, week: s.week, period: s.period, limit: s.limit, lastAt: s.lastAt?.toISOString() ?? null }];
    }),
  ) as Record<CounterKind, CounterInfo>;

  const measure = (rows: { date: string; value: number }[]) => ({
    value: rows.find((r) => r.date === date)?.value,
    last: rows.filter((r) => r.date < date).at(-1),
  });

  return (
    <Reveal key={date}>
      <TodayView
        date={date}
        today={today}
        now={now}
        trackers={trackers}
        events={events.map((e) => ({ id: e.id, kind: e.kind, at: e.at?.toISOString() ?? null }))}
        counters={counters}
        workouts={workouts.map((w) => ({
          id: w.id,
          summary: w.exercises.map((e) => `${e.name} ${formatSets(e.sets, e.kind)}`).join(" · ") || "Empty workout",
        }))}
        workoutsThisWeek={week.reduce((n, d) => n + d.workouts, 0)}
        weight={measure(weights.map((w) => ({ date: w.date, value: w.kg })))}
        waist={measure(waists.map((w) => ({ date: w.date, value: w.cm })))}
        mood={mood}
      />
    </Reveal>
  );
}

function TodaySkeleton() {
  return (
    <>
      <div className="h-[calc(3.5rem+env(safe-area-inset-top))] border-b border-border" />
      <div className="grid grid-cols-2 gap-3 p-4">
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
        <Skeleton className="col-span-2 h-24" />
      </div>
    </>
  );
}
