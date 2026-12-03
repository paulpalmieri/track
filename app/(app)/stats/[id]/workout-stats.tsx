import Link from "next/link";
import { ActivityGrid } from "@/components/activity-grid";
import { Icon } from "@/components/icons";
import { Page, Section, TopBar } from "@/components/top-bar";
import { Stat, StatRow } from "@/components/ui";
import { WorkoutRow } from "@/components/workout-summary";
import { addDays, relativeDay, startOfWeek } from "@/lib/dates";
import { formatValueWithUnit } from "@/lib/format";
import { activityByDay, listExercises, listWorkouts } from "@/lib/queries";
import { getToday } from "@/lib/request";

export async function WorkoutStats() {
  const today = await getToday();
  const [activity, recent, exercises] = await Promise.all([activityByDay(addDays(today, -370), today), listWorkouts({ limit: 5 }), listExercises()]);
  const monthAgo = addDays(today, -29);
  const last30 = activity.filter((d) => d.date >= monthAgo);
  const thisWeek = activity.filter((d) => d.date >= startOfWeek(today)).reduce((n, d) => n + d.workouts, 0);
  const year = activity.filter((d) => d.date > addDays(today, -365)).reduce((n, d) => n + d.workouts, 0);
  const streak = weekStreak(activity.map((d) => d.date), today);
  const link = "text-sm text-accent";

  return (
    <>
      <TopBar
        title="Workouts"
        back={{ href: "/stats", label: "Stats" }}
        action={
          <Link transitionTypes={["nav-forward"]} href="/log" className="btn btn-invisible size-10 px-0 text-accent" aria-label="Log workout">
            <Icon name="plus" className="size-5" />
          </Link>
        }
      />
      <Page>
        <StatRow>
          <Stat label="This week" value={thisWeek} hint={streak > 1 ? `${streak}-week streak` : undefined} />
          <Stat label="Active days · 30d" value={last30.length} hint={`${last30.reduce((n, d) => n + d.sets, 0)} sets`} />
          <Stat label="Last 12 months" value={year} hint="workouts" />
          <Stat label="Exercises" value={exercises.length} />
        </StatRow>

        <Section title="Last year">
          <div className="box p-3">
            <ActivityGrid
              today={today}
              days={activity.map((d) => ({ date: d.date, count: d.sets, detail: d.workouts > 1 ? `in ${d.workouts} workouts` : undefined }))}
            />
          </div>
        </Section>

        <Section title="Recent" action={<Link transitionTypes={["nav-forward"]} href="/workouts" className={link}>All</Link>}>
          {recent.length ? (
            <ul className="box">
              {recent.map((w) => (
                <WorkoutRow key={w.id} workout={w} today={today} />
              ))}
            </ul>
          ) : (
            <p className="box px-4 py-6 text-center text-sm text-fg-muted">No workouts yet.</p>
          )}
        </Section>

        {exercises.length > 0 && (
          <Section title="Exercises" action={<Link transitionTypes={["nav-forward"]} href="/exercises" className={link}>All</Link>}>
            <ul className="box divide-y divide-border">
              {exercises.slice(0, 8).map((e) => (
                <li key={e.id}>
                  <Link transitionTypes={["nav-forward"]} href={`/exercises/${e.id}`} className="flex items-center gap-3 px-4 py-3 active:bg-bg-inset">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{e.name}</span>
                      <span className="block text-xs text-fg-muted">{e.lastDate ? `last ${relativeDay(e.lastDate, today)}` : "never done"}</span>
                    </span>
                    {e.best !== null && <span className="text-sm tnum">best {formatValueWithUnit(e.best, e.kind)}</span>}
                    <Icon name="chevronRight" className="text-fg-muted" />
                  </Link>
                </li>
              ))}
            </ul>
          </Section>
        )}
      </Page>
    </>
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
