import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { removeEvent } from "@/app/actions";
import { ActivityGrid } from "@/components/activity-grid";
import { BarChart, type Bar } from "@/components/bar-chart";
import { ConfirmButton } from "@/components/confirm-button";
import { BackfillForm, LimitForm } from "@/components/habit-forms";
import { Icon } from "@/components/icons";
import { QuickLogButton } from "@/components/quick-log";
import { Segmented } from "@/components/segmented";
import { Skeleton, Stat, StatRow } from "@/components/ui";
import { addDays, dayOf, formatDay, formatElapsed, hourOf, relativeDay, startOfWeek, timeOf } from "@/lib/dates";
import { getCounterSummaries } from "@/lib/habits";
import { countsByDay, eventTimes, listEvents } from "@/lib/queries";
import { getNow, getTimeZone, getToday } from "@/lib/request";
import { COUNTERS, isCounterKind, pluralize } from "@/lib/trackers";

const VIEWS = [
  { value: "30d", label: "30 days" },
  { value: "26w", label: "26 weeks" },
  { value: "52w", label: "1 year" },
] as const;

export default function HabitPage({ params, searchParams }: PageProps<"/habits/[kind]">) {
  return (
    <Suspense fallback={<Skeleton className="h-[560px]" />}>
      <Habit params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Habit({ params, searchParams }: Pick<PageProps<"/habits/[kind]">, "params" | "searchParams">) {
  const [{ kind }, sp, today, tz] = await Promise.all([params, searchParams, getToday(), getTimeZone()]);
  if (!isCounterKind(kind)) notFound();
  const c = COUNTERS[kind];
  const view = VIEWS.find((v) => v.value === sp.view) ?? VIEWS[0];

  const yearAgo = addDays(today, -370);
  const [summaries, daily, times, recent] = await Promise.all([
    getCounterSummaries(today),
    countsByDay(kind, yearAgo, today),
    eventTimes(kind, addDays(today, -29)),
    listEvents({ kind, from: addDays(today, -6), to: today, limit: 300 }),
  ]);
  const s = summaries[kind];
  const byDate = new Map(daily.map((d) => [d.date, d.count]));
  const sum = (from: string, to: string) => daily.filter((d) => d.date >= from && d.date <= to).reduce((n, d) => n + d.count, 0);

  const avg30 = sum(addDays(today, -29), today) / 30;
  const avgPrev30 = sum(addDays(today, -59), addDays(today, -30)) / 30;
  const avgDelta = avg30 - avgPrev30;
  const freeDays30 = Array.from({ length: 30 }, (_, i) => addDays(today, -i)).filter((d) => !byDate.get(d)).length;

  // Bars for the selected view.
  let bars: Bar[];
  let barLimit: number | undefined;
  if (view.value === "30d") {
    bars = Array.from({ length: 30 }, (_, i) => {
      const date = addDays(today, i - 29);
      return { key: date, label: formatDay(date).split(" ")[1], title: formatDay(date, { weekday: true }), value: byDate.get(date) ?? 0 };
    });
    barLimit = s.period === "day" ? s.limit : undefined;
  } else {
    const weeks = view.value === "26w" ? 26 : 52;
    const thisWeek = startOfWeek(today);
    bars = Array.from({ length: weeks }, (_, i) => {
      const ws = addDays(thisWeek, (i - weeks + 1) * 7);
      return { key: ws, label: formatDay(ws), title: `Week of ${formatDay(ws, { year: true })}`, value: sum(ws, addDays(ws, 6)) };
    });
    barLimit = s.period === "week" ? s.limit : undefined;
  }

  const hours = Array.from({ length: 24 }, () => 0);
  for (const t of times) hours[hourOf(t, tz)]++;
  const hourBars: Bar[] = hours.map((v, h) => ({ key: String(h), label: String(h), title: `${String(h).padStart(2, "0")}:00–${String(h).padStart(2, "0")}:59 · last 30 days`, value: v }));

  // Recent entries grouped by day.
  const groups = new Map<string, typeof recent>();
  for (const e of recent) groups.set(e.date, [...(groups.get(e.date) ?? []), e]);

  const now = await getNow();
  const unit: [string, string] = [c.singular, c.plural];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border pb-4">
        <div>
          <Link href="/habits" className="text-sm text-accent hover:underline">
            Habits
          </Link>
          <h1 className="flex items-center gap-2 text-2xl font-normal tracking-tight">
            <Icon name={kind} className="size-5 text-fg-muted" /> {c.label}
          </h1>
        </div>
        <QuickLogButton kind={kind} count={s.current} period={s.period} />
      </div>

      <StatRow>
        <Stat
          label="Today"
          value={s.period === "day" && s.limit !== undefined ? `${s.today} / ${s.limit}` : s.today}
          hint={s.period === "day" && s.limit !== undefined ? (s.today > s.limit ? `${s.today - s.limit} over limit` : `${s.limit - s.today} left`) : undefined}
        />
        <Stat
          label="This week"
          value={s.period === "week" && s.limit !== undefined ? `${s.week} / ${s.limit}` : s.week}
          hint={s.period === "week" && s.limit !== undefined ? (s.week > s.limit ? `${s.week - s.limit} over limit` : `${s.limit - s.week} left`) : undefined}
        />
        <Stat
          label="Daily average · 30d"
          value={avg30.toFixed(1)}
          hint={avgPrev30 > 0 ? `${avgDelta > 0 ? "+" : avgDelta < 0 ? "−" : "±"}${Math.abs(avgDelta).toFixed(1)} vs previous 30d` : `${freeDays30} days without`}
        />
        <Stat label="Since last" value={s.lastAt ? formatElapsed(now - s.lastAt.getTime()) : "—"} hint={s.lastAt ? `${relativeDay(dayOf(s.lastAt, tz), today)} at ${timeOf(s.lastAt, tz)}` : undefined} />
      </StatRow>

      <section className="box">
        <div className="box-header flex-wrap">
          <h2 className="text-sm font-semibold">{view.value === "30d" ? "Per day" : "Per week"}</h2>
          <Segmented value={view.value} items={VIEWS.map((v) => ({ value: v.value, label: v.label, href: `/habits/${kind}?view=${v.value}` }))} />
        </div>
        <div className="p-4">
          <BarChart bars={bars} limit={barLimit} unit={unit} height={220} />
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="min-w-0">
          <h2 className="mb-2 text-base font-semibold">Time of day · last 30 days</h2>
          <div className="box p-4">
            {times.length ? (
              <BarChart bars={hourBars} unit={unit} height={160} labelEvery={3} />
            ) : (
              <p className="py-8 text-center text-sm text-fg-muted">No timed entries in the last 30 days.</p>
            )}
          </div>
        </section>
        <section className="min-w-0">
          <h2 className="mb-2 text-base font-semibold">Last 7 days</h2>
          <div className="box max-h-[236px] overflow-y-auto">
            {groups.size === 0 ? (
              <p className="py-8 text-center text-sm text-fg-muted">Nothing logged in the last 7 days.</p>
            ) : (
              [...groups].map(([date, evs]) => (
                <div key={date} className="border-b border-border last:border-0">
                  <div className="sticky top-0 flex justify-between bg-bg-subtle px-4 py-1.5 text-xs font-semibold">
                    <span>{relativeDay(date, today)}</span>
                    <span className="tnum text-fg-muted">{pluralize(evs.length, c)}</span>
                  </div>
                  <ul className="flex flex-wrap gap-1.5 px-4 py-2">
                    {evs.map((e) => (
                      <li key={e.id}>
                        <form action={removeEvent} className="inline">
                          <input type="hidden" name="id" value={e.id} />
                          <ConfirmButton
                            message={`Delete this ${c.singular}${e.at ? ` logged at ${timeOf(e.at, tz)}` : ""}?`}
                            className="inline-flex items-center gap-1 rounded-full border border-border px-2 py-0.5 text-xs tnum text-fg hover:border-danger hover:text-danger"
                          >
                            {e.at ? timeOf(e.at, tz) : "no time"}
                            <Icon name="x" className="size-3" />
                          </ConfirmButton>
                        </form>
                      </li>
                    ))}
                  </ul>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      <section>
        <h2 className="mb-2 text-base font-semibold">Last year</h2>
        <div className="box p-4">
          <ActivityGrid today={today} days={daily} unit={unit} palette={c.palette} minScale={4} />
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="box">
          <div className="box-header">
            <h2 className="text-sm font-semibold">Add past entries</h2>
          </div>
          <div className="p-4">
            <BackfillForm kind={kind} today={today} />
          </div>
        </section>
        <section className="box">
          <div className="box-header">
            <h2 className="text-sm font-semibold">Limit</h2>
          </div>
          <div className="p-4">
            <LimitForm kind={kind} period={s.period} max={s.limit} />
          </div>
        </section>
      </div>
    </div>
  );
}
