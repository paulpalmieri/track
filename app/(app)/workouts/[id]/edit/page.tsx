import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Page, TopBar } from "@/components/top-bar";
import { FormSkeleton } from "@/components/ui";
import { WorkoutForm } from "@/components/workout-form";
import { getWorkout, lastSetsByExercise, listExercises } from "@/lib/queries";
import { getToday } from "@/lib/request";
import { PageTransition } from "@/components/transitions";

export const metadata: Metadata = { title: "Edit workout" };

export default function EditWorkoutPage({ params }: PageProps<"/workouts/[id]/edit">) {
  return (
    <PageTransition>
      <>
        <Suspense fallback={<TopBar title="Edit workout" />}>
          {params.then(({ id }) => (
            <TopBar title="Edit workout" back={{ href: `/workouts/${id}`, label: "Workout" }} />
          ))}
        </Suspense>
        <Page>
          <Suspense fallback={<FormSkeleton />}>
            <EditForm params={params} />
          </Suspense>
        </Page>
      </>
    </PageTransition>
  );
}

async function EditForm({ params }: { params: PageProps<"/workouts/[id]/edit">["params"] }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const [workout, today, exercises, lastSets] = await Promise.all([getWorkout(id), getToday(), listExercises(), lastSetsByExercise()]);
  if (!workout) notFound();
  return (
    <WorkoutForm
      today={today}
      exercises={exercises.map(({ id, name, kind }) => ({ id, name, kind }))}
      lastSets={lastSets}
      initial={{
        id: workout.id,
        date: workout.date,
        note: workout.note,
        blocks: workout.exercises.map((e) => ({ exerciseId: e.exerciseId, name: e.name, kind: e.kind, sets: e.sets.map(String) })),
      }}
    />
  );
}
