import type { Metadata } from "next";
import { Suspense } from "react";
import { removeWaist, removeWeight, saveWaist, saveWeight } from "@/app/actions";
import { ConfirmButton } from "@/components/confirm-button";
import { Icon } from "@/components/icons";
import { LineChart } from "@/components/line-chart";
import { Segmented } from "@/components/segmented";
import { PageHeader, Skeleton, Stat, StatRow } from "@/components/ui";
import { MeasurementForm } from "@/components/measurement-form";
import { addDays, formatDay } from "@/lib/dates";
import { formatKg, formatSigned } from "@/lib/format";
import { listWaists, listWeights } from "@/lib/queries";
import { getToday } from "@/lib/request";
import { movingAverage } from "@/lib/stats";

export const metadata: Metadata = { title: "Body" };

const ROWS = 20;

const RANGES = [
  { value: "30", label: "1M", days: 30 },
  { value: "90", label: "3M", days: 90 },
  { value: "365", label: "1Y", days: 365 },
  { value: "all", label: "All", days: null },
] as const;

export default function BodyPage({ searchParams }: PageProps<"/body">) {
  return (
    <>
      <PageHeader title="Body" description="Weight and waist, one entry per day each. The weight trend line is a 7-day moving average." />
      <Suspense fallback={<Skeleton className="h-[520px]" />}>
        <WeightContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function WeightContent({ searchParams }: { searchParams: PageProps<"/body">["searchParams"] }) {
  const [sp, today, all, waistsAll] = await Promise.all([searchParams, getToday(), listWeights(), listWaists()]);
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
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-normal">Weight</h2>
        <Segmented value={range.value} items={RANGES.map((r) => ({ value: r.value, label: r.label, href: `/body?range=${r.value}` }))} />
      </div>
      <section className="box p-4">
        <MeasurementForm action={saveWeight} field="kg" label="Weight" today={today} last={latest?.kg} todayValue={todayEntry?.kg} />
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
              <h2 className="text-sm font-semibold">Trend · {range.label}</h2>
            </div>
            <div className="p-4">
              {points.length ? (
                <LineChart points={points} trend={trend} labels={{ points: "Daily", trend: "7-day average" }} unit="kg" height={240} />
              ) : (
                <p className="py-10 text-center text-sm text-fg-muted">No entries in this range.</p>
              )}
            </div>
          </section>

          <section>
            <h2 className="mb-2 text-base font-semibold">Weight entries</h2>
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
                <a href={`/body?range=${range.value}&all=1`} className="block border-t border-border px-4 py-2 text-center text-sm text-accent hover:bg-bg-subtle">
                  Show all {all.length} entries
                </a>
              )}
            </div>
          </section>
        </>
      )}

      <WaistSection today={today} entries={waistsAll} from={from} rangeLabel={range.label} />
    </div>
  );
}

function WaistSection({ today, entries, from, rangeLabel }: { today: string; entries: { date: string; cm: number }[]; from: string | null; rangeLabel: string }) {
  const latest = entries.at(-1);
  const points = entries.filter((w) => !from || w.date >= from).map((w) => ({ date: w.date, value: w.cm }));
  const change = points.length > 1 ? points.at(-1)!.value - points[0].value : null;
  return (
    <div className="space-y-4 border-t border-border pt-6">
      <h2 className="text-xl font-normal">Waist</h2>
      <section className="box p-4">
        <MeasurementForm action={saveWaist} field="cm" label="Waist" today={today} last={latest?.cm} todayValue={entries.find((w) => w.date === today)?.cm} />
      </section>
      {entries.length > 0 && (
        <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
          <section className="box min-w-0">
            <div className="box-header">
              <h3 className="text-sm font-semibold">Trend · {rangeLabel}</h3>
              <span className="text-xs text-fg-muted tnum">
                {latest ? `${latest.cm.toFixed(1)} cm` : ""}
                {change !== null ? ` · ${formatSigned(change)} cm` : ""}
              </span>
            </div>
            <div className="p-4">
              {points.length ? <LineChart points={points} unit="cm" height={200} /> : <p className="py-8 text-center text-sm text-fg-muted">No entries in this range.</p>}
            </div>
          </section>
          <section className="box max-h-[290px] min-w-0 overflow-y-auto">
            <table className="w-full text-sm">
              <tbody>
                {[...entries].reverse().slice(0, 50).map((w) => (
                  <tr key={w.date} className="border-b border-border last:border-0 hover:bg-bg-subtle">
                    <td className="px-4 py-1.5">{formatDay(w.date, { year: w.date.slice(0, 4) !== today.slice(0, 4) })}</td>
                    <td className="px-4 py-1.5 text-right font-medium tnum">{w.cm.toFixed(1)} cm</td>
                    <td className="px-2 py-1 text-right">
                      <form action={removeWaist}>
                        <input type="hidden" name="date" value={w.date} />
                        <ConfirmButton message={`Delete the waist entry for ${w.date}?`} className="btn btn-invisible btn-sm">
                          <Icon name="trash" className="size-3.5" />
                          <span className="sr-only">Delete</span>
                        </ConfirmButton>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
      )}
    </div>
  );
}
