import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Segmented } from "@/components/segmented";
import { Page, TopBar } from "@/components/top-bar";
import { Blankslate, Label, Skeleton } from "@/components/ui";
import { relativeDay } from "@/lib/dates";
import { formatValueWithUnit } from "@/lib/format";
import { listExercises } from "@/lib/queries";
import { getToday } from "@/lib/request";
import { PageTransition } from "@/components/transitions";

export const metadata: Metadata = { title: "Exercises" };

export default function ExercisesPage({ searchParams }: PageProps<"/exercises">) {
  return (
    <PageTransition>
      <>
        <TopBar title="Exercises" back={{ href: "/stats/workout", label: "Workouts" }} />
        <Page>
          <Suspense fallback={<Skeleton className="h-80" />}>
            <ExerciseTable searchParams={searchParams} />
          </Suspense>
        </Page>
      </>
    </PageTransition>
  );
}

async function ExerciseTable({ searchParams }: { searchParams: PageProps<"/exercises">["searchParams"] }) {
  const showArchived = (await searchParams).archived === "1";
  const [today, all] = await Promise.all([getToday(), listExercises({ includeArchived: true })]);
  const archivedCount = all.filter((e) => e.archived).length;
  const exercises = all.filter((e) => e.archived === showArchived);

  return (
    <div className="space-y-3">
      {archivedCount > 0 && (
        <Segmented
          value={showArchived ? "archived" : "active"}
          items={[
            { value: "active", label: `Active (${all.length - archivedCount})`, href: "/exercises" },
            { value: "archived", label: `Archived (${archivedCount})`, href: "/exercises?archived=1" },
          ]}
        />
      )}
      {exercises.length === 0 ? (
        <Blankslate title={showArchived ? "No archived exercises" : "No exercises yet"} action={!showArchived && <Link transitionTypes={["nav-forward"]} href="/log" className="btn btn-primary">Log a workout</Link>}>
          {!showArchived && "Add an exercise from the workout form, e.g. “Push-ups” (reps) or “Plank” (time)."}
        </Blankslate>
      ) : (
        <div className="box overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-bg-subtle text-left text-xs text-fg-muted">
                <th className="px-4 py-2 font-semibold">Exercise</th>
                <th className="px-4 py-2 text-right font-semibold">Best set</th>
                                <th className="px-4 py-2 text-right font-semibold">Last done</th>
              </tr>
            </thead>
            <tbody>
              {exercises.map((e) => (
                <tr key={e.id} className="border-b border-border last:border-0 hover:bg-bg-subtle">
                  <td className="px-4 py-2.5">
                    <Link transitionTypes={["nav-forward"]} href={`/exercises/${e.id}`} className="font-semibold text-accent hover:underline">
                      {e.name}
                    </Link>{" "}
                    <Label>{e.kind === "time" ? "time" : "reps"}</Label>
                  </td>
                  <td className="px-4 py-2.5 text-right tnum">{e.best !== null ? formatValueWithUnit(e.best, e.kind) : "—"}</td>
                                    <td className="px-4 py-2.5 text-right text-fg-muted whitespace-nowrap">{e.lastDate ? relativeDay(e.lastDate, today) : "never"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
