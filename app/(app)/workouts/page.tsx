import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Icon } from "@/components/icons";
import { Page, TopBar } from "@/components/top-bar";
import { Blankslate, Skeleton } from "@/components/ui";
import { WorkoutRow } from "@/components/workout-summary";
import { countWorkouts, listWorkouts } from "@/lib/queries";
import { getToday } from "@/lib/request";
import { PageTransition } from "@/components/transitions";

export const metadata: Metadata = { title: "Workouts" };

const PAGE_SIZE = 30;

export default function WorkoutsPage({ searchParams }: PageProps<"/workouts">) {
  return (
    <PageTransition>
      <>
        <TopBar
          title="All workouts"
          back={{ href: "/stats/workout", label: "Workouts" }}
          action={
            <Link transitionTypes={["nav-forward"]} href="/log" className="btn btn-invisible size-10 px-0 text-accent" aria-label="Log workout">
              <Icon name="plus" className="size-5" />
            </Link>
          }
        />
        <Page>
          <Suspense fallback={<Skeleton className="h-96" />}>
            <WorkoutList searchParams={searchParams} />
          </Suspense>
        </Page>
      </>
    </PageTransition>
  );
}

async function WorkoutList({ searchParams }: { searchParams: PageProps<"/workouts">["searchParams"] }) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);
  const [today, workouts, total] = await Promise.all([
    getToday(),
    listWorkouts({ limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE }),
    countWorkouts(),
  ]);

  if (!total) {
    return (
      <Blankslate title="No workouts yet" action={<Link transitionTypes={["nav-forward"]} href="/log" className="btn btn-primary">Log a workout</Link>}>
        Everything you log will be listed here.
      </Blankslate>
    );
  }

  // Group by month.
  const groups = new Map<string, typeof workouts>();
  for (const w of workouts) {
    const key = w.date.slice(0, 7);
    groups.set(key, [...(groups.get(key) ?? []), w]);
  }
  const pages = Math.ceil(total / PAGE_SIZE);

  return (
    <div className="space-y-6">
      {[...groups].map(([month, ws]) => (
        <section key={month}>
          <h2 className="mb-2 flex items-center gap-2 px-1 text-xs font-semibold tracking-wide text-fg-muted uppercase">
            {new Date(`${month}-01T00:00:00Z`).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" })}
            <span className="counter">{ws.length}</span>
          </h2>
          <ul className="box">
            {ws.map((w) => (
              <WorkoutRow key={w.id} workout={w} today={today} />
            ))}
          </ul>
        </section>
      ))}
      {pages > 1 && (
        <nav className="flex items-center justify-center gap-2" aria-label="Pagination">
          {page > 1 ? <Link className="btn btn-sm" href={`/workouts?page=${page - 1}`}>Newer</Link> : <span className="btn btn-sm opacity-50">Newer</span>}
          <span className="text-xs text-fg-muted tnum">
            Page {page} of {pages}
          </span>
          {page < pages ? <Link className="btn btn-sm" href={`/workouts?page=${page + 1}`}>Older</Link> : <span className="btn btn-sm opacity-50">Older</span>}
        </nav>
      )}
    </div>
  );
}
