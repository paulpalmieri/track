import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { removeWorkout } from "@/app/actions";
import { ConfirmButton } from "@/components/confirm-button";
import { Icon } from "@/components/icons";
import { Label, Skeleton } from "@/components/ui";
import { formatDay } from "@/lib/dates";
import { formatDuration, formatValue } from "@/lib/format";
import { exerciseHistory, getWorkout } from "@/lib/queries";

export default function WorkoutPage({ params }: PageProps<"/workouts/[id]">) {
  return (
    <div className="mx-auto max-w-2xl">
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Workout params={params} />
      </Suspense>
    </div>
  );
}

async function Workout({ params }: { params: PageProps<"/workouts/[id]">["params"] }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const workout = await getWorkout(id);
  if (!workout) notFound();

  // Personal records set in this workout: best set strictly above every earlier session.
  const histories = await Promise.all(workout.exercises.map((e) => exerciseHistory(e.exerciseId)));
  const prs = new Set<number>();
  workout.exercises.forEach((e, i) => {
    const before = histories[i].filter((s) => s.date < workout.date || (s.date === workout.date && s.workoutId < workout.id));
    const prevBest = Math.max(0, ...before.map((s) => s.best));
    if (before.length && Math.max(...e.sets) > prevBest) prs.add(e.exerciseId);
  });

  const totalSets = workout.exercises.reduce((n, e) => n + e.sets.length, 0);

  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3 border-b border-border pb-4">
        <div>
          <Link href="/workouts" className="text-sm text-accent hover:underline">
            Workouts
          </Link>
          <h1 className="text-2xl font-normal tracking-tight">{formatDay(workout.date, { weekday: true, year: true })}</h1>
          <p className="mt-1 text-sm text-fg-muted tnum">
            {workout.exercises.length} exercise{workout.exercises.length === 1 ? "" : "s"} · {totalSets} set{totalSets === 1 ? "" : "s"}
          </p>
        </div>
        <div className="flex gap-2">
          <Link href={`/workouts/${workout.id}/edit`} className="btn">
            <Icon name="pencil" /> Edit
          </Link>
          <form action={removeWorkout}>
            <input type="hidden" name="id" value={workout.id} />
            <ConfirmButton message="Delete this workout? This cannot be undone.">
              <Icon name="trash" /> Delete
            </ConfirmButton>
          </form>
        </div>
      </div>

      {workout.note && <p className="box mb-4 bg-bg-subtle px-4 py-3 text-sm whitespace-pre-wrap">{workout.note}</p>}

      <div className="space-y-4">
        {workout.exercises.map((e, i) => {
          const total = e.sets.reduce((a, b) => a + b, 0);
          return (
            <section key={i} className="box">
              <div className="box-header">
                <div className="flex items-center gap-2">
                  <Link href={`/exercises/${e.exerciseId}`} className="font-semibold hover:text-accent hover:underline">
                    {e.name}
                  </Link>
                  {prs.has(e.exerciseId) && (
                    <Label tone="success">
                      <Icon name="trophy" className="mr-1 size-3" /> PR
                    </Label>
                  )}
                </div>
                <span className="text-xs text-fg-muted tnum">Total {e.kind === "time" ? formatDuration(total) : `${total} reps`}</span>
              </div>
              <table className="w-full text-sm">
                <tbody>
                  {e.sets.map((v, j) => (
                    <tr key={j} className="border-b border-border last:border-0">
                      <td className="w-20 px-4 py-2 text-fg-muted tnum">Set {j + 1}</td>
                      <td className="px-4 py-2 font-medium tnum">
                        {formatValue(v, e.kind)} <span className="font-normal text-fg-muted">{e.kind === "time" ? (v < 60 ? "" : "min") : "reps"}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          );
        })}
      </div>
    </>
  );
}
