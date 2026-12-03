import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ExerciseSettings } from "@/components/exercise-settings";
import { Icon } from "@/components/icons";
import { LineChart } from "@/components/line-chart";
import { Segmented } from "@/components/segmented";
import { Page, TopBar } from "@/components/top-bar";
import { Blankslate, Label, Skeleton, Stat, StatRow } from "@/components/ui";
import { addDays, formatDay, relativeDay } from "@/lib/dates";
import { formatDuration, formatSets, formatValueWithUnit } from "@/lib/format";
import { exerciseHistory, getExercise } from "@/lib/queries";
import { getToday } from "@/lib/request";
import { PageTransition } from "@/components/transitions";

const ROWS = 20;

const RANGES = [
  { value: "90", label: "3M", days: 90 },
  { value: "365", label: "1Y", days: 365 },
  { value: "all", label: "All", days: null },
] as const;

export default function ExercisePage({ params, searchParams }: PageProps<"/exercises/[id]">) {
  return (
    <PageTransition>
      <Suspense fallback={<Skeleton className="m-4 h-[480px]" />}>
        <ExerciseDetail params={params} searchParams={searchParams} />
      </Suspense>
    </PageTransition>
  );
}

async function ExerciseDetail({ params, searchParams }: Pick<PageProps<"/exercises/[id]">, "params" | "searchParams">) {
  const [{ id: rawId }, sp, today] = await Promise.all([params, searchParams, getToday()]);
  const id = Number(rawId);
  if (!Number.isInteger(id)) notFound();
  const [exercise, sessions] = await Promise.all([getExercise(id), exerciseHistory(id)]);
  if (!exercise) notFound();

  const metric = sp.metric === "total" ? "total" : "best";
  const range = RANGES.find((r) => r.value === sp.range) ?? RANGES[2];
  const kind = exercise.kind;
  const fmt = (v: number) => (kind === "time" ? formatDuration(v) : String(Math.round(v)));

  // Running personal record: a session is a PR when its best set beats every earlier session.
  let runningBest = 0;
  const prIds = new Set<number>();
  sessions.forEach((s, i) => {
    if (i > 0 && s.best > runningBest) prIds.add(s.workoutId);
    runningBest = Math.max(runningBest, s.best);
  });
  const best = sessions.reduce<(typeof sessions)[number] | null>((b, s) => (!b || s.best > b.best ? s : b), null);
  const last = sessions.at(-1);
  const from = range.days ? addDays(today, -range.days) : null;
  const visible = from ? sessions.filter((s) => s.date >= from) : sessions;
  // One point per day: if two sessions share a date, keep the better value.
  const byDay = new Map<string, number>();
  for (const s of visible) byDay.set(s.date, Math.max(byDay.get(s.date) ?? 0, metric === "best" ? s.best : s.total));
  const points = [...byDay].map(([date, value]) => ({ date, value }));

  const q = (patch: Record<string, string>) => {
    const p = new URLSearchParams({ metric, range: range.value, ...patch });
    return `/exercises/${id}?${p}`;
  };

  return (
    <>
      <TopBar title={exercise.name} back={{ href: "/stats/workout", label: "Workouts" }} />
      <Page>
        <p className="flex gap-1.5 px-1">
          <Label>{kind === "time" ? "timed" : "reps"}</Label>
          {exercise.archived && <Label>archived</Label>}
        </p>
        {sessions.length === 0 ? (
          <Blankslate title="No sets logged yet">Log a workout with {exercise.name} to see progress here.</Blankslate>
        ) : (
          <>
            <StatRow>
              <Stat label="Personal best" value={best ? formatValueWithUnit(best.best, kind) : "—"} hint={best ? formatDay(best.date, { year: true }) : undefined} />
              <Stat label="Last session" value={last ? formatSets(last.sets, kind) : "—"} hint={last ? relativeDay(last.date, today) : undefined} />
              <Stat label="Sessions" value={sessions.length} hint={`${sessions.reduce((n, s) => n + s.sets.length, 0)} sets total`} />
              <Stat
                label={kind === "time" ? "Total time" : "Total reps"}
                value={kind === "time" ? formatDuration(sessions.reduce((n, s) => n + s.total, 0)) : sessions.reduce((n, s) => n + s.total, 0).toLocaleString("en-US")}
              />
            </StatRow>

            <section className="box">
              <div className="box-header flex-wrap">
                <Segmented
                  value={metric}
                  items={[
                    { value: "best", label: "Best set", href: q({ metric: "best" }) },
                    { value: "total", label: kind === "time" ? "Total time" : "Total reps", href: q({ metric: "total" }) },
                  ]}
                />
                <Segmented value={range.value} items={RANGES.map((r) => ({ value: r.value, label: r.label, href: q({ range: r.value }) }))} />
              </div>
              <div className="p-4">
                {points.length ? (
                  <LineChart points={points} unit={kind === "time" ? "time" : "reps"} zeroBased height={240} />
                ) : (
                  <p className="py-10 text-center text-sm text-fg-muted">No sessions in this range.</p>
                )}
              </div>
            </section>

            <section>
              <h2 className="mb-2 px-1 text-xs font-semibold tracking-wide text-fg-muted uppercase">History</h2>
              <div className="box overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border bg-bg-subtle text-left text-xs text-fg-muted">
                      <th className="px-4 py-2 font-semibold">Date</th>
                      <th className="px-4 py-2 font-semibold">Sets</th>
                      <th className="px-4 py-2 text-right font-semibold">Best</th>
                      <th className="px-4 py-2 text-right font-semibold">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...sessions].reverse().slice(0, sp.all === "1" ? undefined : ROWS).map((s) => (
                      <tr key={s.workoutId} className="border-b border-border last:border-0 hover:bg-bg-subtle">
                        <td className="px-4 py-2 whitespace-nowrap">
                          <Link transitionTypes={["nav-forward"]} href={`/workouts/${s.workoutId}`} className="text-accent hover:underline">
                            {formatDay(s.date, { year: s.date.slice(0, 4) !== today.slice(0, 4) })}
                          </Link>
                        </td>
                        <td className="px-4 py-2 text-fg-muted tnum">{formatSets(s.sets, kind)}</td>
                        <td className="px-4 py-2 text-right tnum whitespace-nowrap">
                          {prIds.has(s.workoutId) && (
                            <span title="Personal record" className="mr-1.5 inline-flex align-middle text-success-fg">
                              <Icon name="trophy" className="size-3.5" />
                            </span>
                          )}
                          {fmt(s.best)}
                        </td>
                        <td className="px-4 py-2 text-right text-fg-muted tnum">{fmt(s.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {sessions.length > ROWS && sp.all !== "1" && (
                  <Link href={`${q({})}&all=1`} scroll={false} className="block border-t border-border px-4 py-2 text-center text-sm text-accent hover:bg-bg-subtle">
                    Show all {sessions.length} sessions
                  </Link>
                )}
              </div>
            </section>
          </>
        )}

        <ExerciseSettings id={exercise.id} name={exercise.name} archived={exercise.archived} hasSets={sessions.length > 0} />
      </Page>
    </>
  );
}
