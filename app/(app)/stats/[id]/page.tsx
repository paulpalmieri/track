import { notFound } from "next/navigation";
import { isCounterKind, isTrackerId } from "@/lib/trackers";
import { CounterStats } from "./counter-stats";
import { MeasureStats } from "./measure-stats";
import { MoodStats } from "./mood-stats";
import { WorkoutStats } from "./workout-stats";
import { RefreshIfStale } from "@/components/freshness";
import { getNow } from "@/lib/request";

export default function TrackerStatsPage({ params, searchParams }: PageProps<"/stats/[id]">) {
  return (
    <>
      <TrackerStats params={params} searchParams={searchParams} />
      <Fresh />
    </>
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

async function Fresh() {
  return <RefreshIfStale renderedAt={await getNow()} />;
}
