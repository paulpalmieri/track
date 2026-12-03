"use client";

import { useOptimistic, useState, useTransition } from "react";
import { saveMood } from "@/app/actions";
import { ENERGY_LABELS, MOOD_LABELS } from "@/lib/trackers";
import { useToast } from "./toast";

type Mood = { mood: number | null; energy: number | null; note: string | null };

/** Daily check-in. Each tap saves immediately; tapping the selected value clears it. */
export function MoodPicker({ date, initial, withNote = false }: { date: string; initial: Mood | null; withNote?: boolean }) {
  const toast = useToast();
  const [, startTransition] = useTransition();
  const [value, setOptimistic] = useOptimistic<Mood, Partial<Mood>>(initial ?? { mood: null, energy: null, note: null }, (m, p) => ({ ...m, ...p }));
  const [note, setNote] = useState(initial?.note ?? "");

  function save(patch: Partial<Mood>) {
    startTransition(async () => {
      setOptimistic(patch);
      const res = await saveMood({ date, ...patch });
      if (res?.error) toast({ message: res.error });
    });
  }

  return (
    <div className="space-y-3">
      <Scale label="Mood" labels={MOOD_LABELS} value={value.mood} onPick={(v) => save({ mood: v === value.mood ? null : v })} />
      <Scale label="Energy" labels={ENERGY_LABELS} value={value.energy} onPick={(v) => save({ energy: v === value.energy ? null : v })} />
      {withNote && (
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            save({ note });
          }}
        >
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note (optional)" className="input" maxLength={2000} />
          <button type="submit" className="btn" disabled={note === (value.note ?? "")}>
            Save
          </button>
        </form>
      )}
    </div>
  );
}

function Scale({ label, labels, value, onPick }: { label: string; labels: readonly string[]; value: number | null; onPick: (v: number) => void }) {
  return (
    <div className="flex items-center gap-3">
      <span className="w-12 shrink-0 text-sm font-semibold">{label}</span>
      <div className="flex flex-1 rounded-md border border-border bg-bg-subtle p-0.5" role="radiogroup" aria-label={label}>
        {labels.map((l, i) => {
          const v = i + 1;
          const active = value === v;
          return (
            <button
              key={v}
              type="button"
              role="radio"
              aria-checked={active}
              title={`${v} · ${l}`}
              onClick={() => onPick(v)}
              className={`flex-1 rounded-[5px] px-1 py-1 text-xs font-medium ${
                active ? "bg-accent text-white" : "text-fg-muted hover:bg-bg-inset hover:text-fg"
              }`}
            >
              <span className="tnum">{v}</span>
            </button>
          );
        })}
      </div>
      <span className="w-16 shrink-0 text-xs text-fg-muted">{value ? labels[value - 1] : "—"}</span>
    </div>
  );
}
