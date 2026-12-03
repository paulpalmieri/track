import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BarChart } from "@/components/bar-chart";
import { Icon } from "@/components/icons";
import { QuickLogCard } from "@/components/quick-log";
import { PageHeader, Skeleton } from "@/components/ui";
import { addDays, formatDay, formatElapsed } from "@/lib/dates";
import { getCounterSummaries } from "@/lib/habits";
import { countsByDay } from "@/lib/queries";
import { getNow, getToday } from "@/lib/request";
import { COUNTER_KINDS, COUNTERS } from "@/lib/trackers";

export const metadata: Metadata = { title: "Habits" };

export default function HabitsPage() {
  return (
    <>
      <PageHeader title="Habits" description="One tap logs one. Set an optional limit on each tracker’s page." />
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Habits />
      </Suspense>
    </>
  );
}

async function Habits() {
  const today = await getToday();
  const from = addDays(today, -13);
  const [summaries, ...series] = await Promise.all([
    getCounterSummaries(today),
    ...COUNTER_KINDS.map((k) => countsByDay(k, from, today)),
  ]);
  const now = await getNow();

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-3 gap-3">
        {COUNTER_KINDS.map((k) => (
          <QuickLogCard key={k} kind={k} count={summaries[k].current} period={summaries[k].period} limit={summaries[k].limit} />
        ))}
      </div>

      <div className="box divide-y divide-border">
        {COUNTER_KINDS.map((k, i) => {
          const s = summaries[k];
          const byDate = new Map(series[i].map((d) => [d.date, d.count]));
          const bars = Array.from({ length: 14 }, (_, j) => {
            const date = addDays(from, j);
            return { key: date, label: formatDay(date).split(" ")[1], title: formatDay(date, { weekday: true }), value: byDate.get(date) ?? 0 };
          });
          const c = COUNTERS[k];
          return (
            <section key={k} className="grid gap-3 p-4 sm:grid-cols-[220px_1fr]">
              <div>
                <Link href={`/habits/${k}`} className="flex items-center gap-2 font-semibold text-accent hover:underline">
                  <Icon name={k} /> {c.label}
                </Link>
                <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
                  <dt className="text-fg-muted">Today</dt>
                  <dd className="tnum">{s.today}</dd>
                  <dt className="text-fg-muted">This week</dt>
                  <dd className="tnum">{s.week}</dd>
                  <dt className="text-fg-muted">Limit</dt>
                  <dd className="tnum">{s.limit !== undefined ? `${s.limit} / ${s.period}` : "—"}</dd>
                  <dt className="text-fg-muted">Last</dt>
                  <dd className="tnum">{s.lastAt ? `${formatElapsed(now - s.lastAt.getTime())} ago` : "—"}</dd>
                </dl>
              </div>
              <BarChart bars={bars} unit={[c.singular, c.plural]} limit={s.period === "day" ? s.limit : undefined} height={120} />
            </section>
          );
        })}
      </div>
    </div>
  );
}
