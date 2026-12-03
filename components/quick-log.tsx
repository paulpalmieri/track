"use client";

import Link from "next/link";
import { useOptimistic, useTransition } from "react";
import { logEvent, undoEvent } from "@/app/actions";
import { COUNTERS, pluralize, type CounterKind, type LimitPeriod } from "@/lib/trackers";
import { Icon } from "./icons";
import { useToast } from "./toast";

export type QuickLogProps = {
  kind: CounterKind;
  /** Count for the headline period (today, or this week for weekly limits). */
  count: number;
  period: LimitPeriod;
  limit?: number;
};

function useQuickLog(kind: CounterKind, count: number) {
  const toast = useToast();
  const [pending, startTransition] = useTransition();
  const [optimistic, add] = useOptimistic(count, (c: number, delta: number) => Math.max(0, c + delta));
  const c = COUNTERS[kind];

  function log() {
    startTransition(async () => {
      add(1);
      const res = await logEvent(kind);
      if ("error" in res) {
        toast({ message: res.error });
        return;
      }
      toast({
        message: `${c.label} logged at ${res.time}`,
        action: { label: "Undo", onClick: () => startTransition(async () => {
          add(-1);
          await undoEvent(res.id);
        }) },
      });
    });
  }
  return { count: optimistic, log, pending };
}

/** Header variant: Primer "Star"-style button + counter. */
export function QuickLogButton({ kind, count, period }: QuickLogProps) {
  const c = COUNTERS[kind];
  const q = useQuickLog(kind, count);
  return (
    <button
      type="button"
      onClick={q.log}
      className="btn gap-0 overflow-hidden p-0"
      aria-label={`Log a ${c.singular} (${pluralize(q.count, c)} ${period === "day" ? "today" : "this week"})`}
      title={`Log a ${c.singular}`}
    >
      <span className="flex h-full items-center gap-1.5 px-2.5">
        <Icon name={kind} />
        <span className="hidden sm:inline">{c.label}</span>
      </span>
      <span className="flex h-full items-center border-l border-border bg-bg px-2.5 tnum">{q.count}</span>
    </button>
  );
}

/** Overview variant: the whole card is the tap target. */
export function QuickLogCard({ kind, count, period, limit }: QuickLogProps) {
  const c = COUNTERS[kind];
  const q = useQuickLog(kind, count);
  const over = limit !== undefined && q.count > limit;
  const pct = limit ? Math.min(100, (q.count / limit) * 100) : 0;
  return (
    <div className="box relative flex flex-col overflow-hidden">
      <button
        type="button"
        onClick={q.log}
        className="flex flex-1 flex-col items-start gap-1 p-3 text-left hover:bg-bg-subtle active:bg-bg-inset"
        aria-label={`Log a ${c.singular}`}
      >
        <span className="flex w-full min-w-0 items-center gap-1.5 text-sm font-semibold">
          <Icon name={kind} className="size-4 text-fg-muted" />
          <span className="truncate">{c.label}</span>
          <span className="ml-auto hidden size-6 shrink-0 items-center justify-center rounded-md border border-border bg-bg-subtle text-fg-muted sm:flex">
            <Icon name="plus" className="size-3.5" />
          </span>
        </span>
        <span className="tnum text-2xl font-semibold">
          {q.count}
          {limit !== undefined && <span className="text-base font-normal text-fg-muted"> / {limit}</span>}
        </span>
        <span className={`text-xs ${over ? "text-danger" : "text-fg-muted"}`}>
          {period === "day" ? "today" : "this week"}
          {over && " · over limit"}
        </span>
      </button>
      {limit !== undefined && limit > 0 && (
        <div className="h-1 bg-bg-inset" aria-hidden="true">
          <div className={`h-full ${over ? "bg-danger" : "bg-fg-muted/50"}`} style={{ width: `${pct}%` }} />
        </div>
      )}
      <Link href={`/habits/${kind}`} className="border-t border-border px-3 py-1.5 text-xs text-accent hover:bg-bg-subtle">
        Details
      </Link>
    </div>
  );
}
