import Link from "next/link";
import type { WorkoutDetail } from "@/lib/queries";
import { relativeDay } from "@/lib/dates";
import { formatSets } from "@/lib/format";
import { Icon } from "./icons";

export function WorkoutRow({ workout, today }: { workout: WorkoutDetail; today: string }) {
  const totalSets = workout.exercises.reduce((n, e) => n + e.sets.length, 0);
  return (
    <li className="border-b border-border last:border-b-0">
      <Link href={`/workouts/${workout.id}`} className="group flex items-start gap-3 px-4 py-3 hover:bg-bg-subtle">
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-2">
            <span className="font-semibold group-hover:text-accent">{relativeDay(workout.date, today)}</span>
            <span className="text-xs text-fg-muted tnum">
              {workout.exercises.length} exercise{workout.exercises.length === 1 ? "" : "s"} · {totalSets} set
              {totalSets === 1 ? "" : "s"}
            </span>
          </div>
          <p className="mt-0.5 text-sm text-fg-muted">
            {workout.exercises.map((e, i) => (
              <span key={i}>
                {i > 0 && <span className="mx-1.5">·</span>}
                <span className="whitespace-nowrap">
                  <span className="text-fg">{e.name}</span> <span className="tnum">{formatSets(e.sets, e.kind)}</span>
                </span>
              </span>
            ))}
          </p>
          {workout.note && <p className="mt-1 truncate text-xs text-fg-muted italic">{workout.note}</p>}
        </div>
        <Icon name="chevronRight" className="mt-1 size-4 text-fg-muted" />
      </Link>
    </li>
  );
}
