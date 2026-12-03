import type { Metadata } from "next";
import { Suspense } from "react";
import { removeWeight } from "@/app/actions";
import { ConfirmButton } from "@/components/confirm-button";
import { Icon } from "@/components/icons";
import { LineChart } from "@/components/line-chart";
import { Segmented } from "@/components/segmented";
import { PageHeader, Skeleton, Stat, StatRow } from "@/components/ui";
import { WeightForm } from "@/components/weight-form";
import { addDays, formatDay } from "@/lib/dates";
import { formatKg, formatSigned } from "@/lib/format";
import { listWeights } from "@/lib/queries";
import { getToday } from "@/lib/request";
import { movingAverage } from "@/lib/stats";

export const metadata: Metadata = { title: "Weight" };

const ROWS = 20;

const RANGES = [
  { value: "30", label: "1M", days: 30 },
  { value: "90", label: "3M", days: 90 },
  { value: "365", label: "1Y", days: 365 },
  { value: "all", label: "All", days: null },
] as const;

export default function WeightPage({ searchParams }: PageProps<"/weight">) {
  return (
    <>
      <PageHeader title="Weight" description="One entry per day. The trend line is a 7-day moving average." />
      <Suspense fallback={<Skeleton className="h-[520px]" />}>
        <WeightContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function WeightContent({ searchParams }: { searchParams: PageProps<"/weight">["searchParams"] }) {
  const [sp, today, all] = await Promise.all([searchParams, getToday(), listWeights()]);
  const range = RANGES.find((r) => r.value === sp.range) ?? RANGES[1];
  const from = range.days ? addDays(today, -range.days) : null;

  const allPoints = all.map((w) => ({ date: w.date, value: w.kg }));
  const avgAll = movingAverage(allPoints, 7);
  const points = from ? allPoints.filter((p) => p.date >= from) : allPoints;
  const trend = from ? avgAll.filter((p) => p.date >= from) : avgAll;

  const latest = all.at(-1);
  const todayEntry = all.find((w) => w.date === today);
  const change = points.length > 1 ? trend.at(-1)!.value - trend[0].value : null;
  const min = points.length ? Math.min(...points.map((p) => p.value)) : null;
  const max = points.length ? Math.max(...points.map((p) => p.value)) : null;

  return (
    <div className="space-y-6">
      <section className="box p-4">
        <WeightForm today={today} lastKg={latest?.kg} todayKg={todayEntry?.kg} />
      </section>

      {all.length > 0 && (
        <>
          <StatRow>
            <Stat label="Latest" value={latest ? formatKg(latest.kg) : "—"} hint={latest ? formatDay(latest.date, { year: true }) : undefined} />
            <Stat label="7-day average" value={avgAll.length ? formatKg(avgAll.at(-1)!.value) : "—"} />
            <Stat
              label={`Change · ${range.label}`}
              value={change !== null ? `${formatSigned(change)} kg` : "—"}
              hint="based on 7-day average"
            />
            <Stat label={`Range · ${range.label}`} value={min !== null && max !== null ? `${min.toFixed(1)}–${max.toFixed(1)}` : "—"} hint="kg, min–max" />
          </StatRow>

          <section className="box">
            <div className="box-header">
              <h2 className="text-sm font-semibold">Trend</h2>
              <Segmented value={range.value} items={RANGES.map((r) => ({ value: r.value, label: r.label, href: `/weight?range=${r.value}` }))} />
            </div>
            <div className="p-4">
              {points.length ? (
                <LineChart points={points} trend={trend} labels={{ points: "Daily", trend: "7-day average" }} unit="kg" height={260} />
              ) : (
                <p className="py-10 text-center text-sm text-fg-muted">No entries in this range.</p>
              )}
            </div>
          </section>

          <section>
            <h2 className="mb-2 text-base font-semibold">Entries</h2>
            <div className="box">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-bg-subtle text-left text-xs text-fg-muted">
                    <th className="px-4 py-2 font-semibold">Date</th>
                    <th className="px-4 py-2 text-right font-semibold">Weight</th>
                    <th className="px-4 py-2 text-right font-semibold">Δ</th>
                    <th className="w-10 px-2 py-2" />
                  </tr>
                </thead>
                <tbody>
                  {[...all].reverse().slice(0, sp.all === "1" ? undefined : ROWS).map((w, i) => {
                    const prev = all[all.length - 2 - i]; // previous entry chronologically
                    const d = prev ? w.kg - prev.kg : null;
                    return (
                      <tr key={w.date} className="border-b border-border last:border-0 hover:bg-bg-subtle">
                        <td className="px-4 py-1.5">{formatDay(w.date, { weekday: true, year: w.date.slice(0, 4) !== today.slice(0, 4) })}</td>
                        <td className="px-4 py-1.5 text-right font-medium tnum">{w.kg.toFixed(1)}</td>
                        <td className="px-4 py-1.5 text-right text-fg-muted tnum">{d === null ? "" : formatSigned(d)}</td>
                        <td className="px-2 py-1 text-right">
                          <form action={removeWeight}>
                            <input type="hidden" name="date" value={w.date} />
                            <ConfirmButton message={`Delete the entry for ${w.date}?`} className="btn btn-invisible btn-sm">
                              <Icon name="trash" className="size-3.5" />
                              <span className="sr-only">Delete</span>
                            </ConfirmButton>
                          </form>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {all.length > ROWS && sp.all !== "1" && (
                <a href={`/weight?range=${range.value}&all=1`} className="block border-t border-border px-4 py-2 text-center text-sm text-accent hover:bg-bg-subtle">
                  Show all {all.length} entries
                </a>
              )}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
