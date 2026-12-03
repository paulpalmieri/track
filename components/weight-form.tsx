"use client";

import { useActionState, useEffect, useRef } from "react";
import { saveWeight, type ActionState } from "@/app/actions";
import { Icon } from "./icons";

export function WeightForm({ today, lastKg, todayKg }: { today: string; lastKg?: number; todayKg?: number }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(saveWeight, null);
  const kgRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (state?.ok) kgRef.current?.blur();
  }, [state]);

  return (
    <form action={action} className="flex flex-wrap items-end gap-2">
      <div>
        <label htmlFor="w-date" className="label">
          Date
        </label>
        <input id="w-date" name="date" type="date" defaultValue={today} max={today} required className="input w-40" />
      </div>
      <div>
        <label htmlFor="w-kg" className="label">
          Weight
        </label>
        <div className="relative">
          <input
            ref={kgRef}
            id="w-kg"
            name="kg"
            inputMode="decimal"
            defaultValue={todayKg ?? ""}
            placeholder={lastKg ? lastKg.toFixed(1) : "75.0"}
            required
            className="input tnum w-28 pr-8"
            autoComplete="off"
          />
          <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm text-fg-muted">kg</span>
        </div>
      </div>
      <button type="submit" disabled={pending} className="btn btn-primary">
        <Icon name="check" /> {pending ? "Saving…" : "Save"}
      </button>
      {state?.error && <p className="w-full text-sm text-danger">{state.error}</p>}
      {state?.ok && !pending && <p className="w-full text-sm text-success-fg">Saved. Logging the same date again overwrites it.</p>}
    </form>
  );
}
