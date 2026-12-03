import Link from "next/link";
import { removeMood } from "@/app/actions";
import { ConfirmButton } from "@/components/confirm-button";
import { Icon } from "@/components/icons";
import { LineChart } from "@/components/line-chart";
import { MoodButton } from "@/components/sheet-buttons";
import { Page, Section, TopBar } from "@/components/top-bar";
import { Stat, StatRow } from "@/components/ui";
import { addDays, formatDay } from "@/lib/dates";
import { getMood, listMoods } from "@/lib/queries";
import { getToday } from "@/lib/request";
import { ENERGY_LABELS, MOOD_LABELS } from "@/lib/trackers";

export async function MoodStats() {
  const today = await getToday();
  const [current, history] = await Promise.all([getMood(today), listMoods({ from: addDays(today, -89) })]);
  const moodPts = history.filter((m) => m.mood != null).map((m) => ({ date: m.date, value: m.mood! }));
  const energyPts = history.filter((m) => m.energy != null).map((m) => ({ date: m.date, value: m.energy! }));
  const avg = (xs: { date: string; value: number }[], days: number) => {
    const ys = xs.filter((x) => x.date > addDays(today, -days));
    return ys.length ? (ys.reduce((n, x) => n + x.value, 0) / ys.length).toFixed(1) : "—";
  };

  return (
    <>
      <TopBar title="Mood" back={{ href: "/stats", label: "Stats" }} action={<MoodButton date={today} mood={current} />} />
      <Page>
        {history.length === 0 ? (
          <p className="box px-4 py-8 text-center text-sm text-fg-muted">No check-ins yet. Tap + to add one.</p>
        ) : (
          <>
            <StatRow>
              <Stat label="Mood · 7 days" value={avg(moodPts, 7)} hint={`${avg(moodPts, 90)} over 90 days`} />
              <Stat label="Energy · 7 days" value={avg(energyPts, 7)} hint={`${avg(energyPts, 90)} over 90 days`} />
            </StatRow>
            <Section title="Mood · 90 days">
              <div className="box p-3">
                <LineChart points={moodPts} unit="score" domain={[1, 5]} height={150} />
              </div>
            </Section>
            <Section title="Energy · 90 days">
              <div className="box p-3">
                <LineChart points={energyPts} unit="score" domain={[1, 5]} height={150} />
              </div>
            </Section>
            <Section title="History">
              <ul className="box divide-y divide-border">
                {[...history].reverse().slice(0, 60).map((m) => (
                  <li key={m.date} className="flex items-center gap-3 py-1 pr-1 pl-4">
                    <Link href={m.date === today ? "/" : `/?date=${m.date}`} className="min-w-0 flex-1 py-1.5">
                      <span className="block text-sm">{formatDay(m.date, { weekday: true })}</span>
                      <span className="block truncate text-xs text-fg-muted">
                        Mood {m.mood ? `${m.mood} ${MOOD_LABELS[m.mood - 1]}` : "—"} · Energy {m.energy ? `${m.energy} ${ENERGY_LABELS[m.energy - 1]}` : "—"}
                        {m.note ? ` · ${m.note}` : ""}
                      </span>
                    </Link>
                    <form action={removeMood}>
                      <input type="hidden" name="date" value={m.date} />
                      <ConfirmButton message={`Delete the check-in for ${formatDay(m.date)}?`} className="btn btn-invisible size-10 px-0 hover:text-danger">
                        <Icon name="trash" />
                        <span className="sr-only">Delete</span>
                      </ConfirmButton>
                    </form>
                  </li>
                ))}
              </ul>
            </Section>
          </>
        )}
      </Page>
    </>
  );
}
