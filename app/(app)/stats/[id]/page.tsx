import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Page, TopBar } from "@/components/top-bar";
import { Skeleton } from "@/components/ui";
import { isCounterKind, isTrackerId } from "@/lib/trackers";
import { CounterStats } from "./counter-stats";
import { MeasureStats } from "./measure-stats";
import { MoodStats } from "./mood-stats";
import { WorkoutStats } from "./workout-stats";
import { PageTransition } from "@/components/transitions";

export default function TrackerStatsPage({ params, searchParams }: PageProps<"/stats/[id]">) {
  return (
    <PageTransition>
      <Suspense
        fallback={
          <>
            <TopBar title="" back={{ href: "/stats", label: "Stats" }} />
            <Page>
              <Skeleton className="h-[480px]" />
            </Page>
          </>
        }
      >
        <TrackerStats params={params} searchParams={searchParams} />
      </Suspense>
    </PageTransition>
  );
}

async function TrackerStats({ params, searchParams }: Pick<PageProps<"/stats/[id]">, "params" | "searchParams">) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  if (!isTrackerId(id)) notFound();
  const view = typeof sp.view === "string" ? sp.view : undefined;
  if (isCounterKind(id)) return <CounterStats kind={id} view={view} />;
  if (id === "workout") return <WorkoutStats />;
  if (id === "weight" || id === "waist") return <MeasureStats kind={id} view={view} />;
  return <MoodStats />;
}
