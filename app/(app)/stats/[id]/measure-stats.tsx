import { removeWaist, removeWeight } from "@/app/actions";
import { ConfirmButton } from "@/components/confirm-button";
import { Icon } from "@/components/icons";
import { LineChart } from "@/components/line-chart";
import { Segmented } from "@/components/segmented";
import { MeasureButton } from "@/components/sheet-buttons";
import { Page, Section, TopBar } from "@/components/top-bar";
import { Stat, StatRow } from "@/components/ui";
import { addDays, formatDay } from "@/lib/dates";
import { formatSigned } from "@/lib/format";
import { listWaists, listWeights } from "@/lib/queries";
import { getToday } from "@/lib/request";
import { movingAverage } from "@/lib/stats";
import { TRACKERS } from "@/lib/trackers";

const RANGES = [
  { value: "30", label: "1M", days: 30 },
  { value: "90", label: "3M", days: 90 },
  { value: "365", label: "1Y", days: 365 },
  { value: "all", label: "All", days: null },
] as const;

export async function MeasureStats({ kind, view }: { kind: "weight" | "waist"; view?: string }) {
  const today = await getToday();
  const unit = kind === "weight" ? "kg" : "cm";
  const all =
    kind === "weight"
      ? (await listWeights()).map((w) => ({ date: w.date, value: w.kg }))
      : (await listWaists()).map((w) => ({ date: w.date, value: w.cm }));
  const range = RANGES.find((r) => r.value === view) ?? RANGES[1];
  const from = range.days ? addDays(today, -range.days) : null;
  const avgAll = kind === "weight" ? movingAverage(all, 7) : null;
  const points = from ? all.filter((p) => p.date >= from) : all;
  const trend = avgAll && (from ? avgAll.filter((p) => p.date >= from) : avgAll);
  const series = trend ?? points;
  const change = series.length > 1 ? series.at(-1)!.value - series[0].value : null;
  const latest = all.at(-1);
  const todayValue = all.find((p) => p.date === today)?.value;
  const remove = kind === "weight" ? removeWeight : removeWaist;
  const fmt = (v: number) => `${v.toFixed(1)} ${unit}`;

  return (
    <>
      <TopBar
        title={TRACKERS[kind].label}
        back={{ href: "/stats", label: "Stats" }}
        action={<MeasureButton kind={kind} date={today} value={todayValue} last={all.filter((p) => p.date < today).at(-1)} />}
      />
      <Page>
        {all.length === 0 ? (
          <p className="box px-4 py-8 text-center text-sm text-fg-muted">No entries yet. Tap + to add one.</p>
        ) : (
          <>
            <StatRow>
              <Stat label="Latest" value={latest ? fmt(latest.value) : "—"} hint={latest ? formatDay(latest.date, { year: true }) : undefined} />
              <Stat
                label={`Change · ${range.label}`}
                value={change !== null ? `${formatSigned(change)} ${unit}` : "—"}
                hint={trend ? "7-day average" : undefined}
              />
            </StatRow>
            <Section
              title="Trend"
              action={<Segmented value={range.value} items={RANGES.map((r) => ({ value: r.value, label: r.label, href: `/stats/${kind}?view=${r.value}` }))} />}
            >
              <div className="box p-3">
                {points.length ? (
                  <LineChart points={points} trend={trend ?? undefined} labels={trend ? { points: "Daily", trend: "7-day average" } : undefined} unit={unit} height={220} />
                ) : (
                  <p className="py-10 text-center text-sm text-fg-muted">No entries in this range.</p>
                )}
              </div>
            </Section>
            <Section title="Entries">
              <ul className="box divide-y divide-border">
                {[...all].reverse().slice(0, 60).map((p, i, rev) => {
                  const prev = rev[i + 1];
                  return (
                    <li key={p.date} className="flex h-12 items-center gap-3 pr-1 pl-4">
                      <span className="flex-1 text-sm">{formatDay(p.date, { weekday: true, year: p.date.slice(0, 4) !== today.slice(0, 4) })}</span>
                      <span className="text-xs text-fg-muted tnum">{prev ? formatSigned(p.value - prev.value) : ""}</span>
                      <span className="w-20 text-right text-sm font-semibold tnum">{fmt(p.value)}</span>
                      <form action={remove}>
                        <input type="hidden" name="date" value={p.date} />
                        <ConfirmButton message={`Delete ${fmt(p.value)} on ${formatDay(p.date)}?`} className="btn btn-invisible size-10 px-0 hover:text-danger">
                          <Icon name="trash" />
                          <span className="sr-only">Delete</span>
                        </ConfirmButton>
                      </form>
                    </li>
                  );
                })}
              </ul>
            </Section>
          </>
        )}
      </Page>
    </>
  );
}
