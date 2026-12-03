"use client";

import { useActionState } from "react";
import { editExercise, removeExercise, type ActionState } from "@/app/actions";
import { ConfirmButton } from "./confirm-button";
import { Icon } from "./icons";

export function ExerciseSettings({ id, name, archived, hasSets }: { id: number; name: string; archived: boolean; hasSets: boolean }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(editExercise, null);
  return (
    <details className="box group">
      <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-2.5 text-sm font-semibold [&::-webkit-details-marker]:hidden">
        <Icon name="chevronRight" className="size-4 text-fg-muted transition-transform group-open:rotate-90" />
        Settings
      </summary>
      <div className="space-y-4 border-t border-border p-4">
        <form action={action} className="flex flex-wrap items-end gap-2">
          <input type="hidden" name="id" value={id} />
          <div className="min-w-48 flex-1">
            <label htmlFor="ex-name" className="label">
              Name
            </label>
            <input id="ex-name" name="name" defaultValue={name} required maxLength={80} className="input" />
          </div>
          <button type="submit" className="btn" disabled={pending}>
            Rename
          </button>
        </form>
        {state?.error && <p className="text-sm text-danger">{state.error}</p>}
        <div className="flex flex-wrap gap-2 border-t border-border pt-4">
          <form action={action}>
            <input type="hidden" name="id" value={id} />
            <input type="hidden" name="archived" value={archived ? "false" : "true"} />
            <button type="submit" className="btn" disabled={pending}>
              <Icon name="archive" /> {archived ? "Unarchive" : "Archive"}
            </button>
          </form>
          {!hasSets && (
            <form action={removeExercise}>
              <input type="hidden" name="id" value={id} />
              <ConfirmButton message={`Delete “${name}”?`}>
                <Icon name="trash" /> Delete
              </ConfirmButton>
            </form>
          )}
        </div>
        <p className="text-xs text-fg-muted">
          Archived exercises are hidden from the workout form and the list, but keep their history.
          {hasSets ? " Exercises with logged sets can’t be deleted." : ""}
        </p>
      </div>
    </details>
  );
}
