"use client";

import { useActionState } from "react";
import { addPastEvents, saveLimit, type ActionState } from "@/app/actions";
import { COUNTERS, type CounterKind, type LimitPeriod } from "@/lib/trackers";
import { Icon } from "./icons";

export function BackfillForm({ kind, today }: { kind: CounterKind; today: string }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(addPastEvents, null);
  const c = COUNTERS[kind];
  return (
    <form action={action} className="flex flex-wrap items-end gap-2">
      <input type="hidden" name="kind" value={kind} />
      <div>
        <label className="label" htmlFor={`${kind}-date`}>Date</label>
        <input id={`${kind}-date`} name="date" type="date" defaultValue={today} max={today} required className="input w-40" />
      </div>
      <div>
        <label className="label" htmlFor={`${kind}-time`}>
          Time <span className="font-normal text-fg-muted">(optional)</span>
        </label>
        <input id={`${kind}-time`} name="time" type="time" className="input w-28" />
      </div>
      <div>
        <label className="label" htmlFor={`${kind}-count`}>Count</label>
        <input id={`${kind}-count`} name="count" type="number" inputMode="numeric" min={1} max={100} defaultValue={1} required className="input tnum w-20" />
      </div>
      <button type="submit" className="btn" disabled={pending}>
        <Icon name="plus" /> Add {c.plural}
      </button>
      {state?.error && <p className="w-full text-sm text-danger">{state.error}</p>}
      {state?.ok && !pending && <p className="w-full text-sm text-success-fg">Added.</p>}
    </form>
  );
}

export function LimitForm({ kind, period, max }: { kind: CounterKind; period: LimitPeriod; max?: number }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(saveLimit, null);
  const c = COUNTERS[kind];
  return (
    <form action={action} className="flex flex-wrap items-end gap-2">
      <input type="hidden" name="kind" value={kind} />
      <div>
        <label className="label" htmlFor={`${kind}-max`}>At most</label>
        <input
          id={`${kind}-max`}
          name="max"
          type="number"
          inputMode="numeric"
          min={0}
          max={1000}
          defaultValue={max ?? ""}
          placeholder="No limit"
          className="input tnum w-28"
        />
      </div>
      <div>
        <label className="label" htmlFor={`${kind}-period`}>{c.plural} per</label>
        <select id={`${kind}-period`} name="period" defaultValue={period} className="input w-28">
          <option value="day">day</option>
          <option value="week">week</option>
        </select>
      </div>
      <button type="submit" className="btn" disabled={pending}>
        Save limit
      </button>
      {state?.error && <p className="w-full text-sm text-danger">{state.error}</p>}
      {state?.ok && !pending && <p className="w-full text-sm text-success-fg">Saved. Leave the field empty to remove the limit.</p>}
    </form>
  );
}
