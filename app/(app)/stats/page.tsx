import type { Metadata } from "next";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { Icon } from "@/components/icons";
import { MiniBars } from "@/components/mini-bars";
import { Page, Section, TopBar } from "@/components/top-bar";
import { Skeleton } from "@/components/ui";
import { addDays, startOfWeek } from "@/lib/dates";
import { formatSigned } from "@/lib/format";
import { activityByDay, countsByDay, getTodayTrackers, listMoods, listWaists, listWeights } from "@/lib/queries";
import { getToday } from "@/lib/request";
import { COUNTERS, isCounterKind, TRACKER_IDS, TRACKERS, type TrackerId } from "@/lib/trackers";
import { PageTransition, Reveal } from "@/components/transitions";

export const metadata: Metadata = { title: "Stats" };

export default function StatsPage() {
  return (
    <PageTransition>
      <>
        <TopBar title="Stats" />
        <Page>
          <Suspense fallback={<Skeleton className="h-80" />}>
            <Reveal>
              <StatsList />
            </Reveal>
          </Suspense>
        </Page>
      </>
    </PageTransition>
  );
}

type Row = { id: TrackerId; line: ReactNode; bars?: number[]; tone?: "accent" | "orange" | "brown" | "green" };

async function StatsList() {
  const [today, shown] = await Promise.all([getToday(), getTodayTrackers()]);
  const from = addDays(today, -29);
  const days14 = Array.from({ length: 14 }, (_, i) => addDays(today, i - 13));

  const rows = await Promise.all(
    TRACKER_IDS.map(async (id): Promise<Row> => {
      if (isCounterKind(id)) {
        const daily = await countsByDay(id, from, today);
        const by = new Map(daily.map((d) => [d.date, d.count]));
        const total = daily.reduce((n, d) => n + d.count, 0);
        return {
          id,
          line: `${(total / 30).toFixed(1)} per day · ${by.get(today) ?? 0} today`,
          bars: days14.map((d) => by.get(d) ?? 0),
          tone: COUNTERS[id].palette,
        };
      }
      if (id === "workout") {
        const act = await activityByDay(from, today);
        const by = new Map(act.map((d) => [d.date, d.sets]));
        const week = act.filter((d) => d.date >= startOfWeek(today)).reduce((n, d) => n + d.workouts, 0);
        return { id, line: `${week} this week · ${act.length} active days in 30`, bars: days14.map((d) => by.get(d) ?? 0), tone: "green" };
      }
      if (id === "weight" || id === "waist") {
        const rows = id === "weight" ? (await listWeights({ from: addDays(today, -60) })).map((w) => ({ date: w.date, v: w.kg })) : (await listWaists({ from: addDays(today, -60) })).map((w) => ({ date: w.date, v: w.cm }));
        const latest = rows.at(-1);
        const monthAgo = rows.filter((r) => r.date <= from).at(-1);
        const unit = id === "weight" ? "kg" : "cm";
        return {
          id,
          line: latest
            ? `${latest.v.toFixed(1)} ${unit}${monthAgo ? ` · ${formatSigned(latest.v - monthAgo.v)} in 30 days` : ""}`
            : "No entries in the last 60 days",
        };
      }
      const moods = await listMoods({ from: addDays(today, -6) });
      const avg = (k: "mood" | "energy") => {
        const xs = moods.map((m) => m[k]).filter((x): x is number => x != null);
        return xs.length ? (xs.reduce((a, b) => a + b, 0) / xs.length).toFixed(1) : "—";
      };
      return { id, line: moods.length ? `7-day average: mood ${avg("mood")} · energy ${avg("energy")}` : "No check-ins this week" };
    }),
  );

  const visible = rows.filter((r) => shown.includes(r.id));
  const others = rows.filter((r) => !shown.includes(r.id));
  return (
    <>
      <List rows={visible} />
      {others.length > 0 && (
        <Section title="Not on Today">
          <List rows={others} />
        </Section>
      )}
    </>
  );
}

function List({ rows }: { rows: Row[] }) {
  if (!rows.length) return null;
  return (
    <ul className="box divide-y divide-border">
      {rows.map((r) => (
        <li key={r.id}>
          <Link transitionTypes={["nav-forward"]} href={`/stats/${r.id}`} className="flex items-center gap-3 px-4 py-3 active:bg-bg-inset">
            <Icon name={TRACKERS[r.id].icon} className="size-5 text-fg-muted" />
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold">{TRACKERS[r.id].label}</span>
              <span className="block truncate text-xs text-fg-muted tnum">{r.line}</span>
            </span>
            {r.bars && <MiniBars values={r.bars} tone={r.tone} />}
            <Icon name="chevronRight" className="text-fg-muted" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
