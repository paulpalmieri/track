import type { Metadata } from "next";
import { Suspense } from "react";
import { FormSkeleton, PageHeader } from "@/components/ui";
import { WorkoutForm } from "@/components/workout-form";
import { lastSetsByExercise, listExercises } from "@/lib/queries";
import { getToday } from "@/lib/request";

export const metadata: Metadata = { title: "Log workout" };

export default function LogPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Log workout" description="Add exercises, then fill in each set. Sets are prefilled from last time." />
      <Suspense fallback={<FormSkeleton />}>
        <LogForm />
      </Suspense>
    </div>
  );
}

async function LogForm() {
  const [today, exercises, lastSets] = await Promise.all([getToday(), listExercises(), lastSetsByExercise()]);
  return (
    <WorkoutForm today={today} exercises={exercises.map(({ id, name, kind }) => ({ id, name, kind }))} lastSets={lastSets} />
  );
}
