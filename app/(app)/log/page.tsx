import type { Metadata } from "next";
import { Suspense } from "react";
import { Page, TopBar } from "@/components/top-bar";
import { FormSkeleton } from "@/components/ui";
import { WorkoutForm } from "@/components/workout-form";
import { DATE_RE } from "@/lib/dates";
import { lastSetsByExercise, listExercises } from "@/lib/queries";
import { getToday } from "@/lib/request";
import { PageTransition } from "@/components/transitions";

export const metadata: Metadata = { title: "Log workout" };

export default function LogPage({ searchParams }: PageProps<"/log">) {
  return (
    <PageTransition>
      <>
        <TopBar title="Log workout" back={{ href: "/", label: "Today" }} />
        <Page>
          <Suspense fallback={<FormSkeleton />}>
            <LogForm searchParams={searchParams} />
          </Suspense>
        </Page>
      </>
    </PageTransition>
  );
}

async function LogForm({ searchParams }: { searchParams: PageProps<"/log">["searchParams"] }) {
  const [sp, today, exercises, lastSets] = await Promise.all([searchParams, getToday(), listExercises(), lastSetsByExercise()]);
  const date = typeof sp.date === "string" && DATE_RE.test(sp.date) && sp.date <= today ? sp.date : today;
  return (
    <WorkoutForm
      today={today}
      defaultDate={date}
      exercises={exercises.map(({ id, name, kind }) => ({ id, name, kind }))}
      lastSets={lastSets}
    />
  );
}
