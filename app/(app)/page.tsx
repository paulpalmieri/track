import Link from "next/link";
import { Suspense } from "react";
import { ActivityGrid } from "@/components/activity-grid";
import { Icon } from "@/components/icons";
import { LineChart } from "@/components/line-chart";
import { Blankslate, Skeleton, Stat, StatRow } from "@/components/ui";
import { WorkoutRow } from "@/components/workout-summary";
import { addDays, startOfWeek } from "@/lib/dates";
import { formatKg, formatSigned } from "@/lib/format";
import { activityByDay, listWeights, listWorkouts } from "@/lib/queries";
import { getToday } from "@/lib/request";
import { movingAverage } from "@/lib/stats";
import { MoodPicker } from "@/components/mood-picker";
import { QuickLogCard } from "@/components/quick-log";
import { getCounterSummaries } from "@/lib/habits";
import { getMood } from "@/lib/queries";
import { COUNTER_KINDS } from "@/lib/trackers";

export default function OverviewPage({ searchParams }: PageProps<"/">) {
  return (
    <Suspense fallback={<OverviewSkeleton />}>
      <Overview searchParams={searchParams} />
    </Suspense>
  );
}

async function Overview({ searchParams }: { searchParams: PageProps<"/">["searchParams"] }) {
  const [{ saved }, today] = await Promise.all([searchParams, getToday()]);
  const yearAgo = addDays(today, -370);
  const [activity, recent, weights, counters, mood] = await Promise.all([
    activityByDay(yearAgo, today),
    listWorkouts({ limit: 6 }),
    listWeights({ from: addDays(today, -97) }),
    getCounterSummaries(today),
    getMood(today),
  ]);

  const weekStart = startOfWeek(today);
  const monthAgo = addDays(today, -29);
  const thisWeek = activity.filter((d) => d.date >= weekStart).reduce((n, d) => n + d.workouts, 0);
  const active30 = activity.filter((d) => d.date >= monthAgo).length;
  const sets30 = activity.filter((d) => d.date >= monthAgo).reduce((n, d) => n + d.sets, 0);
  const yearWorkouts = activity.filter((d) => d.date > addDays(today, -365)).reduce((n, d) => n + d.workouts, 0);
  const streak = weekStreak(activity.map((d) => d.date), today);

  const latestWeight = weights.at(-1);
  const weightMonthAgo = weights.filter((w) => w.date <= monthAgo).at(-1);
  const delta = latestWeight && weightMonthAgo ? latestWeight.kg - weightMonthAgo.kg : null;

  const weightPoints = weights.filter((w) => w.date >= addDays(today, -90)).map((w) => ({ date: w.date, value: w.kg }));

  return (
    <div className="space-y-6">
      {saved && (
        <div className="flex items-center gap-2 rounded-md border border-success-fg/40 bg-success-fg/10 px-4 py-2.5 text-sm">
          <Icon name="check" className="text-success-fg" />
          Workout saved.
          <Link href={`/workouts/${saved}`} className="ml-auto text-accent hover:underline">
            View
          </Link>
        </div>
      )}

      <section aria-label="Quick log" className="grid gap-3 lg:grid-cols-[3fr_2fr]">
        <div className="grid grid-cols-3 gap-3">
          {COUNTER_KINDS.map((k) => (
            <QuickLogCard key={k} kind={k} count={counters[k].current} period={counters[k].period} limit={counters[k].limit} />
          ))}
        </div>
        <div className="box p-3">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-sm font-semibold">How are you today?</h2>
            <Link href="/mood" className="text-xs text-accent hover:underline">
              History
            </Link>
          </div>
          <MoodPicker date={today} initial={mood} />
        </div>
      </section>

      <StatRow>
        <Stat label="This week" value={`${thisWeek} workout${thisWeek === 1 ? "" : "s"}`} hint={streak > 1 ? `${streak}-week streak` : streak === 1 ? "Active this week" : "No workouts yet"} />
        <Stat label="Last 30 days" value={`${active30} active day${active30 === 1 ? "" : "s"}`} hint={`${sets30} sets`} />
        <Stat label="Last 12 months" value={`${yearWorkouts} workout${yearWorkouts === 1 ? "" : "s"}`} />
        <Stat
          label="Weight"
          value={latestWeight ? formatKg(latestWeight.kg) : "—"}
          hint={delta !== null ? `${formatSigned(delta)} kg vs 30d ago` : latestWeight ? `on ${latestWeight.date}` : "Not logged yet"}
        />
      </StatRow>

      <section>
        <h2 className="mb-2 text-base font-normal">
          <span className="font-semibold">{yearWorkouts}</span> workouts in the last year
        </h2>
        <div className="box p-4">
          <ActivityGrid
            today={today}
            days={activity.map((d) => ({ date: d.date, count: d.sets, detail: d.workouts > 1 ? `in ${d.workouts} workouts` : undefined }))}
          />
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
        <section className="min-w-0">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-base font-semibold">Recent workouts</h2>
            <Link href="/workouts" className="text-sm text-accent hover:underline">
              View all
            </Link>
          </div>
          {recent.length ? (
            <ul className="box">
              {recent.map((w) => (
                <WorkoutRow key={w.id} workout={w} today={today} />
              ))}
            </ul>
          ) : (
            <Blankslate
              title="No workouts yet"
              action={
                <Link href="/log" className="btn btn-primary">
                  <Icon name="plus" /> Log your first workout
                </Link>
              }
            >
              Log a workout and it will show up in the activity grid above.
            </Blankslate>
          )}
        </section>

        <section className="min-w-0">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-base font-semibold">Weight · 90 days</h2>
            <Link href="/body" className="text-sm text-accent hover:underline">
              {latestWeight?.date === today ? "Details" : "Log weight"}
            </Link>
          </div>
          <div className="box p-4">
            {weightPoints.length ? (
              <LineChart
                points={weightPoints}
                trend={movingAverage(weightPoints, 7)}
                labels={{ points: "Daily", trend: "7-day average" }}
                unit="kg"
                height={200}
              />
            ) : (
              <p className="py-10 text-center text-sm text-fg-muted">No weight entries in the last 90 days.</p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

/** Consecutive weeks (ending this week or last week) with at least one workout. */
function weekStreak(dates: string[], today: string): number {
  const weeks = new Set(dates.map(startOfWeek));
  let cursor = startOfWeek(today);
  if (!weeks.has(cursor)) cursor = addDays(cursor, -7);
  let n = 0;
  while (weeks.has(cursor)) {
    n++;
    cursor = addDays(cursor, -7);
  }
  return n;
}

function OverviewSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-[74px]" />
      <div>
        <Skeleton className="mb-2 h-5 w-56" />
        <Skeleton className="h-[160px]" />
      </div>
      <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
        <Skeleton className="h-64" />
        <Skeleton className="h-64" />
      </div>
    </div>
  );
}
