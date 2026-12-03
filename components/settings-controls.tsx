"use client";

import { useActionState, useOptimistic, useTransition } from "react";
import { saveLimit, setTrackerVisible, type ActionState } from "@/app/actions";
import { COUNTERS, TRACKERS, type CounterKind, type LimitPeriod, type TrackerId } from "@/lib/trackers";
import { Icon } from "./icons";

/** Row with an iOS-style switch: show or hide a tracker on Today. */
export function TrackerToggle({ id, on }: { id: TrackerId; on: boolean }) {
  const [value, setValue] = useOptimistic(on);
  const [, startTransition] = useTransition();
  const t = TRACKERS[id];
  return (
    <button
      type="button"
      role="switch"
      aria-checked={value}
      onClick={() =>
        startTransition(async () => {
          setValue(!value);
          await setTrackerVisible(id, !value);
        })
      }
      className="flex w-full items-center gap-3 px-4 py-3 text-left active:bg-bg-inset"
    >
      <Icon name={t.icon} className="size-5 text-fg-muted" />
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold">{t.label}</span>
        <span className="block text-xs text-fg-muted">{t.hint}</span>
      </span>
      <span className={`relative h-6 w-10 shrink-0 rounded-full transition-colors ${value ? "bg-success" : "bg-border"}`} aria-hidden="true">
        <span className={`absolute top-0.5 size-5 rounded-full bg-white shadow transition-[left] ${value ? "left-[18px]" : "left-0.5"}`} />
      </span>
    </button>
  );
}

export function LimitRow({ kind, period, max }: { kind: CounterKind; period: LimitPeriod; max?: number }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(saveLimit, null);
  const c = COUNTERS[kind];
  return (
    <form action={action} className="px-4 py-3">
      <input type="hidden" name="kind" value={kind} />
      <div className="flex items-center gap-2">
        <Icon name={kind} className="size-5 text-fg-muted" />
        <label htmlFor={`${kind}-max`} className="flex-1 text-sm font-semibold">
          {TRACKERS[kind].label}
        </label>
        <input
          id={`${kind}-max`}
          name="max"
          type="number"
          inputMode="numeric"
          min={0}
          max={1000}
          defaultValue={max ?? ""}
          placeholder="—"
          className="input h-9 w-16 text-center tnum"
        />
        <select name="period" defaultValue={period} aria-label={`${c.plural} per`} className="input h-9 w-[5.5rem]">
          <option value="day">/ day</option>
          <option value="week">/ week</option>
        </select>
        <button type="submit" className="btn h-9" disabled={pending}>
          Save
        </button>
      </div>
      {state?.error && <p className="mt-1 text-xs text-danger">{state.error}</p>}
      {state?.ok && !pending && <p className="mt-1 text-xs text-success-fg">Saved.</p>}
    </form>
  );
}
