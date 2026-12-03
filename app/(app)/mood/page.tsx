import type { Metadata } from "next";
import { Suspense } from "react";
import { removeMood } from "@/app/actions";
import { ConfirmButton } from "@/components/confirm-button";
import { Icon } from "@/components/icons";
import { LineChart } from "@/components/line-chart";
import { MoodPicker } from "@/components/mood-picker";
import { PageHeader, Skeleton, Stat, StatRow } from "@/components/ui";
import { addDays, DATE_RE, formatDay } from "@/lib/dates";
import { getMood, listMoods } from "@/lib/queries";
import { getToday } from "@/lib/request";
import { ENERGY_LABELS, MOOD_LABELS } from "@/lib/trackers";

export const metadata: Metadata = { title: "Mood" };

export default function MoodPage({ searchParams }: PageProps<"/mood">) {
  return (
    <>
      <PageHeader title="Mood" description="A quick daily check-in, 1 (worst) to 5 (best). Tap a selected value again to clear it." />
      <Suspense fallback={<Skeleton className="h-96" />}>
        <MoodContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function MoodContent({ searchParams }: { searchParams: PageProps<"/mood">["searchParams"] }) {
  const [sp, today] = await Promise.all([searchParams, getToday()]);
  const date = typeof sp.date === "string" && DATE_RE.test(sp.date) && sp.date <= today ? sp.date : today;
  const from = addDays(today, -89);
  const [current, history] = await Promise.all([getMood(date), listMoods({ from })]);

  const moodPts = history.filter((m) => m.mood != null).map((m) => ({ date: m.date, value: m.mood! }));
  const energyPts = history.filter((m) => m.energy != null).map((m) => ({ date: m.date, value: m.energy! }));
  const avg = (xs: { value: number }[]) => (xs.length ? (xs.reduce((n, x) => n + x.value, 0) / xs.length).toFixed(1) : "—");
  const last7 = (xs: { date: string; value: number }[]) => xs.filter((x) => x.date > addDays(today, -7));

  return (
    <div className="space-y-6">
      <section className="box">
        <div className="box-header">
          <h2 className="text-sm font-semibold">{date === today ? "Today" : formatDay(date, { weekday: true, year: true })}</h2>
          <form className="flex items-center gap-2">
            <label htmlFor="mood-date" className="sr-only">Date</label>
            <input id="mood-date" name="date" type="date" defaultValue={date} max={today} className="input h-7 w-36 text-xs" />
            <button type="submit" className="btn btn-sm">Go</button>
          </form>
        </div>
        <div className="p-4">
          <MoodPicker key={date} date={date} initial={current} withNote />
        </div>
      </section>

      {history.length > 0 && (
        <>
          <StatRow>
            <Stat label="Mood · 7 days" value={avg(last7(moodPts))} hint="average" />
            <Stat label="Mood · 90 days" value={avg(moodPts)} hint={`${moodPts.length} check-ins`} />
            <Stat label="Energy · 7 days" value={avg(last7(energyPts))} hint="average" />
            <Stat label="Energy · 90 days" value={avg(energyPts)} hint={`${energyPts.length} check-ins`} />
          </StatRow>

          <div className="grid gap-6 lg:grid-cols-2">
            {[
              { title: "Mood · 90 days", pts: moodPts },
              { title: "Energy · 90 days", pts: energyPts },
            ].map(({ title, pts }) => (
              <section key={title} className="min-w-0">
                <h2 className="mb-2 text-base font-semibold">{title}</h2>
                <div className="box p-4">
                  {pts.length ? <LineChart points={pts} unit="score" domain={[1, 5]} height={180} /> : <p className="py-8 text-center text-sm text-fg-muted">No data yet.</p>}
                </div>
              </section>
            ))}
          </div>

          <section>
            <h2 className="mb-2 text-base font-semibold">History</h2>
            <div className="box overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-bg-subtle text-left text-xs text-fg-muted">
                    <th className="px-4 py-2 font-semibold">Date</th>
                    <th className="px-4 py-2 font-semibold">Mood</th>
                    <th className="px-4 py-2 font-semibold">Energy</th>
                    <th className="hidden px-4 py-2 font-semibold sm:table-cell">Note</th>
                    <th className="w-10" />
                  </tr>
                </thead>
                <tbody>
                  {[...history].reverse().slice(0, 30).map((m) => (
                    <tr key={m.date} className="border-b border-border last:border-0 hover:bg-bg-subtle">
                      <td className="px-4 py-1.5 whitespace-nowrap">
                        <a href={`/mood?date=${m.date}`} className="text-accent hover:underline">{formatDay(m.date, { weekday: true })}</a>
                      </td>
                      <td className="px-4 py-1.5 tnum">{m.mood ? `${m.mood} · ${MOOD_LABELS[m.mood - 1]}` : "—"}</td>
                      <td className="px-4 py-1.5 tnum">{m.energy ? `${m.energy} · ${ENERGY_LABELS[m.energy - 1]}` : "—"}</td>
                      <td className="hidden max-w-xs truncate px-4 py-1.5 text-fg-muted sm:table-cell">{m.note}</td>
                      <td className="px-2 py-1 text-right">
                        <form action={removeMood}>
                          <input type="hidden" name="date" value={m.date} />
                          <ConfirmButton message={`Delete the check-in for ${m.date}?`} className="btn btn-invisible btn-sm">
                            <Icon name="trash" className="size-3.5" />
                            <span className="sr-only">Delete</span>
                          </ConfirmButton>
                        </form>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
