import { ActivityGrid } from "@/components/activity-grid";
import { BarChart, type Bar } from "@/components/bar-chart";
import { Segmented } from "@/components/segmented";
import { Page, Section, TopBar } from "@/components/top-bar";
import { Stat, StatRow } from "@/components/ui";
import { addDays, dayOf, formatDay, formatElapsed, hourOf, relativeDay, startOfWeek, timeOf } from "@/lib/dates";
import { getCounterSummaries } from "@/lib/habits";
import { countsByDay, eventTimes } from "@/lib/queries";
import { getNow, getToday } from "@/lib/request";
import { COUNTERS, TRACKERS, type CounterKind } from "@/lib/trackers";

const VIEWS = [
  { value: "30d", label: "30 days" },
  { value: "26w", label: "26 weeks" },
  { value: "52w", label: "1 year" },
] as const;

export async function CounterStats({ kind, view: rawView }: { kind: CounterKind; view?: string }) {
  const today = await getToday();
  const c = COUNTERS[kind];
  const view = VIEWS.find((v) => v.value === rawView) ?? VIEWS[0];
  const [summaries, daily, times, now] = await Promise.all([
    getCounterSummaries(today),
    countsByDay(kind, addDays(today, -370), today),
    eventTimes(kind, addDays(today, -29)),
    getNow(),
  ]);
  const s = summaries[kind];
  const byDate = new Map(daily.map((d) => [d.date, d.count]));
  const sum = (from: string, to: string) => daily.filter((d) => d.date >= from && d.date <= to).reduce((n, d) => n + d.count, 0);
  const avg30 = sum(addDays(today, -29), today) / 30;
  const avgPrev30 = sum(addDays(today, -59), addDays(today, -30)) / 30;
  const delta = avg30 - avgPrev30;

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
  for (const t of times) hours[hourOf(t)]++;
  const hourBars: Bar[] = hours.map((v, h) => {
    const hh = String(h).padStart(2, "0");
    return { key: hh, label: String(h), title: `${hh}:00–${hh}:59 · last 30 days`, value: v };
  });
  const unit: [string, string] = [c.singular, c.plural];
  const limitHint = (n: number, limit?: number) => (limit === undefined ? undefined : n > limit ? `${n - limit} over limit` : `${limit - n} left`);

  return (
    <>
      <TopBar title={TRACKERS[kind].label} back={{ href: "/stats", label: "Stats" }} />
      <Page>
        <StatRow>
          <Stat label="Today" value={s.today} hint={s.period === "day" ? limitHint(s.today, s.limit) : undefined} />
          <Stat label="This week" value={s.week} hint={s.period === "week" ? limitHint(s.week, s.limit) : undefined} />
          <Stat
            label="Per day · 30d"
            value={avg30.toFixed(1)}
            hint={avgPrev30 > 0 ? `${delta > 0 ? "+" : delta < 0 ? "−" : "±"}${Math.abs(delta).toFixed(1)} vs prior 30d` : undefined}
          />
          <Stat
            label="Since last"
            value={s.lastAt ? formatElapsed(now - s.lastAt.getTime()) : "—"}
            hint={s.lastAt ? `${relativeDay(dayOf(s.lastAt), today)} ${timeOf(s.lastAt)}` : undefined}
          />
        </StatRow>

        <Section
          title={view.value === "30d" ? "Per day" : "Per week"}
          action={<Segmented value={view.value} items={VIEWS.map((v) => ({ value: v.value, label: v.label, href: `/stats/${kind}?view=${v.value}` }))} />}
        >
          <div className="box p-3">
            <BarChart bars={bars} limit={barLimit} unit={unit} height={200} />
          </div>
        </Section>

        <Section title="Time of day · 30 days">
          <div className="box p-3">
            {times.length ? (
              <BarChart bars={hourBars} unit={unit} height={140} labelEvery={3} />
            ) : (
              <p className="py-8 text-center text-sm text-fg-muted">No timed entries yet.</p>
            )}
          </div>
        </Section>

        <Section title="Last year">
          <div className="box p-3">
            <ActivityGrid today={today} days={daily} unit={unit} palette={c.palette} minScale={4} />
          </div>
        </Section>
      </Page>
    </>
  );
}
