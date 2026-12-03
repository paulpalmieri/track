import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Page, TopBar } from "@/components/top-bar";
import { WorkoutForm } from "@/components/workout-form";
import { getWorkout, lastSetsByExercise, listExercises } from "@/lib/queries";
import { getToday } from "@/lib/request";
import { PageTransition } from "@/components/transitions";

export const metadata: Metadata = { title: "Edit workout" };

export default async function EditWorkoutPage({ params }: PageProps<"/workouts/[id]/edit">) {
  const { id } = await params;
  return (
    <PageTransition>
      <>
        <TopBar title="Edit workout" back={{ href: `/workouts/${id}`, label: "Workout" }} />
        <Page>
          <EditForm params={params} />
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
