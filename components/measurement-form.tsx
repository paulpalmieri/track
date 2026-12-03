"use client";

import { useActionState } from "react";
import type { ActionState } from "@/app/actions";
import { Icon } from "./icons";

/** Date + value form for daily body measurements (weight in kg, waist in cm). One entry per date. */
export function MeasurementForm({
  action: serverAction,
  field,
  label,
  today,
  last,
  todayValue,
}: {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  field: "kg" | "cm";
  label: string;
  today: string;
  last?: number;
  todayValue?: number;
}) {
  const [state, action, pending] = useActionState<ActionState, FormData>(serverAction, null);
  return (
    <form action={action} className="flex flex-wrap items-end gap-2">
      <div>
        <label htmlFor={`${field}-date`} className="label">Date</label>
        <input id={`${field}-date`} name="date" type="date" defaultValue={today} max={today} required className="input w-40" />
      </div>
      <div>
        <label htmlFor={`${field}-value`} className="label">{label}</label>
        <div className="relative">
          <input
            id={`${field}-value`}
            name={field}
            inputMode="decimal"
            defaultValue={todayValue ?? ""}
            placeholder={last ? last.toFixed(1) : field === "kg" ? "75.0" : "85.0"}
            required
            autoComplete="off"
            className="input tnum w-28 pr-9"
          />
          <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm text-fg-muted">{field}</span>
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
