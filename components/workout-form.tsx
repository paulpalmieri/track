"use client";

import Link from "next/link";
import { useActionState, useEffect, useId, useMemo, useRef, useState } from "react";
import { saveWorkout, type ActionState } from "@/app/actions";
import type { ExerciseKind } from "@/lib/db/schema";
import { formatDay } from "@/lib/dates";
import { formatDuration, formatSets, parseSetValue } from "@/lib/format";
import { Icon } from "./icons";

export type ExerciseOption = { id: number; name: string; kind: ExerciseKind };
type Block = { key: string; exerciseId?: number; name: string; kind: ExerciseKind; sets: string[] };
type Initial = { id: number; date: string; note: string | null; blocks: Omit<Block, "key">[] };

const DRAFT_KEY = "track:workout-draft:v1";
let keySeq = 0;
const newKey = () => `b${++keySeq}`;

export function WorkoutForm({
  exercises,
  lastSets,
  today,
  defaultDate,
  initial,
}: {
  exercises: ExerciseOption[];
  lastSets: Record<number, { date: string; sets: number[] }>;
  today: string;
  /** Date preselected for a new workout (e.g. logging for yesterday). */
  defaultDate?: string;
  initial?: Initial;
}) {
  const isEdit = Boolean(initial);
  const [date, setDate] = useState(initial?.date ?? defaultDate ?? today);
  const [note, setNote] = useState(initial?.note ?? "");
  const [blocks, setBlocks] = useState<Block[]>(() => initial?.blocks.map((b) => ({ ...b, key: newKey() })) ?? []);
  const [restored, setRestored] = useState(false);
  const [clientError, setClientError] = useState<string | null>(null);
  const [state, action, pending] = useActionState<ActionState, FormData>(saveWorkout, null);

  // Draft persistence for new workouts (survives phone lock / accidental reloads).
  const loaded = useRef(false);
  useEffect(() => {
    if (isEdit) return;
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) {
        const draft = JSON.parse(raw) as { date: string; note: string; blocks: Block[] };
        if (draft.blocks?.length) {
          // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time restore from storage
          setBlocks(draft.blocks.map((b) => ({ ...b, key: newKey() })));
          setDate(draft.date || today);
          setNote(draft.note || "");
          setRestored(true);
        }
      }
    } catch {}
    loaded.current = true;
  }, [isEdit, today]);
  useEffect(() => {
    if (isEdit || !loaded.current) return;
    try {
      if (blocks.length || note) localStorage.setItem(DRAFT_KEY, JSON.stringify({ date, note, blocks }));
      else localStorage.removeItem(DRAFT_KEY);
    } catch {}
  }, [isEdit, date, note, blocks]);

  function discardDraft() {
    try {
      localStorage.removeItem(DRAFT_KEY);
    } catch {}
    setBlocks([]);
    setNote("");
    setDate(today);
    setRestored(false);
  }

  function addExercise(opt: { id?: number; name: string; kind: ExerciseKind }) {
    const prev = opt.id !== undefined ? lastSets[opt.id] : undefined;
    setBlocks((bs) => [
      ...bs,
      { key: newKey(), exerciseId: opt.id, name: opt.name, kind: opt.kind, sets: prev ? prev.sets.map(String) : [""] },
    ]);
    setClientError(null);
  }

  const update = (key: string, fn: (b: Block) => Block) => setBlocks((bs) => bs.map((b) => (b.key === key ? fn(b) : b)));

  const payload = useMemo(
    () =>
      JSON.stringify({
        date,
        note,
        exercises: blocks
          .map((b) => ({
            ...(b.exerciseId !== undefined ? { id: b.exerciseId } : { name: b.name, kind: b.kind }),
            sets: b.sets.map((s) => parseSetValue(s)).filter((v): v is number => v !== null),
          }))
          .filter((e) => e.sets.length > 0),
      }),
    [date, note, blocks],
  );

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    const parsed = JSON.parse(payload) as { exercises: unknown[] };
    if (!blocks.length) {
      e.preventDefault();
      setClientError("Add at least one exercise.");
    } else if (parsed.exercises.length !== blocks.length) {
      e.preventDefault();
      setClientError("Every exercise needs at least one set with a value.");
    } else {
      setClientError(null);
      if (!isEdit) {
        try {
          localStorage.removeItem(DRAFT_KEY);
        } catch {}
      }
    }
  }

  const usedIds = new Set(blocks.map((b) => b.exerciseId).filter((id) => id !== undefined));
  const error = clientError ?? state?.error;

  return (
    <form action={action} onSubmit={onSubmit} className="space-y-4">
      <input type="hidden" name="payload" value={payload} />
      {initial && <input type="hidden" name="id" value={initial.id} />}

      {restored && (
        <div className="flex items-center justify-between gap-3 rounded-md border border-accent/40 bg-accent-subtle px-3 py-2 text-sm">
          <span>Unsaved draft restored.</span>
          <button type="button" onClick={discardDraft} className="btn btn-sm">
            Discard
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label htmlFor="date" className="label">
            Date
          </label>
          <input id="date" type="date" value={date} max={today} onChange={(e) => setDate(e.target.value)} required className="input w-44" />
        </div>
        <div className="flex gap-1.5 pb-0.5">
          {date !== today && (
            <button type="button" className="btn btn-sm" onClick={() => setDate(today)}>
              Today
            </button>
          )}
        </div>
      </div>

      {blocks.map((b, i) => (
        <ExerciseBlock
          key={b.key}
          block={b}
          index={i}
          last={b.exerciseId !== undefined ? lastSets[b.exerciseId] : undefined}
          onChange={(fn) => update(b.key, fn)}
          onRemove={() => setBlocks((bs) => bs.filter((x) => x.key !== b.key))}
        />
      ))}

      <ExercisePicker
        options={exercises.filter((e) => !usedIds.has(e.id))}
        allNames={exercises.map((e) => e.name.toLowerCase()).concat(blocks.map((b) => b.name.toLowerCase()))}
        onPick={addExercise}
        autoFocus={!isEdit && blocks.length === 0}
      />

      <div>
        <label htmlFor="note" className="label">
          Note <span className="font-normal text-fg-muted">(optional)</span>
        </label>
        <textarea
          id="note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={2}
          className="input h-auto py-1.5"
          placeholder="How did it feel?"
        />
      </div>

      {error && <p className="rounded-md border border-danger/40 bg-danger-subtle px-3 py-2 text-sm">{error}</p>}

      <div className="flex items-center gap-2 border-t border-border pt-4">
        <button type="submit" disabled={pending} className="btn btn-primary">
          <Icon name="check" />
          {pending ? "Saving…" : isEdit ? "Save changes" : "Save workout"}
        </button>
        <Link transitionTypes={["nav-back"]} href={initial ? `/workouts/${initial.id}` : "/"} className="btn">
          Cancel
        </Link>
      </div>
    </form>
  );
}

function ExerciseBlock({
  block,
  index,
  last,
  onChange,
  onRemove,
}: {
  block: Block;
  index: number;
  last?: { date: string; sets: number[] };
  onChange: (fn: (b: Block) => Block) => void;
  onRemove: () => void;
}) {
  const isNew = block.exerciseId === undefined;
  const lastRef = useRef<HTMLInputElement>(null);
  const [focusLast, setFocusLast] = useState(false);
  useEffect(() => {
    if (focusLast) {
      lastRef.current?.focus();
      lastRef.current?.select();
      // eslint-disable-next-line react-hooks/set-state-in-effect -- reset one-shot focus flag
      setFocusLast(false);
    }
  }, [focusLast]);

  const unit = block.kind === "time" ? "sec" : "reps";
  const total = block.sets.reduce((sum, s) => sum + (parseSetValue(s) ?? 0), 0);

  return (
    <section className="box">
      <div className="box-header">
        <div className="flex min-w-0 items-center gap-2">
          <span className="text-xs text-fg-muted tnum">{index + 1}.</span>
          <h3 className="truncate font-semibold">{block.name}</h3>
          {isNew ? (
            <div className="flex rounded-md border border-border text-xs" role="group" aria-label="Exercise type">
              {(["reps", "time"] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => onChange((b) => ({ ...b, kind: k }))}
                  aria-pressed={block.kind === k}
                  className={`px-2 py-0.5 first:rounded-l-md last:rounded-r-md ${block.kind === k ? "bg-accent text-white" : "text-fg-muted hover:bg-bg-inset"}`}
                >
                  {k === "reps" ? "Reps" : "Time"}
                </button>
              ))}
            </div>
          ) : null}
          {isNew && <span className="text-xs text-success-fg">new</span>}
        </div>
        <button type="button" onClick={onRemove} className="btn btn-invisible btn-sm" aria-label={`Remove ${block.name}`}>
          <Icon name="x" />
        </button>
      </div>
      <div className="p-3">
        {last && (
          <p className="mb-2 flex items-center gap-1.5 text-xs text-fg-muted">
            <Icon name="repeat" className="size-3.5" />
            Last time ({formatDay(last.date)}): <span className="tnum font-medium text-fg">{formatSets(last.sets, block.kind)}</span>
          </p>
        )}
        <ol className="space-y-1.5">
          {block.sets.map((s, i) => {
            const parsed = parseSetValue(s);
            return (
              <li key={i} className="flex items-center gap-2">
                <span className="w-10 shrink-0 text-xs text-fg-muted tnum">Set {i + 1}</span>
                <input
                  ref={i === block.sets.length - 1 ? lastRef : undefined}
                  value={s}
                  onChange={(e) => onChange((b) => ({ ...b, sets: b.sets.map((v, j) => (j === i ? e.target.value : v)) }))}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      onChange((b) => ({ ...b, sets: [...b.sets, b.sets[b.sets.length - 1] ?? ""] }));
                      setFocusLast(true);
                    }
                  }}
                  inputMode="numeric"
                  enterKeyHint="next"
                  placeholder={block.kind === "time" ? "60 or 1:00" : "0"}
                  aria-label={`${block.name} set ${i + 1} ${unit}`}
                  className={`input tnum w-28 ${s && parsed === null ? "border-danger" : ""}`}
                />
                <span className="w-10 text-xs text-fg-muted">{unit}</span>
                {block.kind === "time" && parsed !== null && parsed >= 60 && /^\d+$/.test(s.trim()) && (
                  <span className="text-xs text-fg-muted tnum">{formatDuration(parsed)}</span>
                )}
                <button
                  type="button"
                  className="btn btn-invisible btn-sm ml-auto"
                  onClick={() => onChange((b) => ({ ...b, sets: b.sets.filter((_, j) => j !== i) }))}
                  disabled={block.sets.length === 1}
                  aria-label={`Remove set ${i + 1}`}
                >
                  <Icon name="trash" className="size-3.5" />
                </button>
              </li>
            );
          })}
        </ol>
        <div className="mt-2.5 flex items-center justify-between">
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => {
              onChange((b) => ({ ...b, sets: [...b.sets, b.sets[b.sets.length - 1] ?? ""] }));
              setFocusLast(true);
            }}
          >
            <Icon name="plus" className="size-3.5" />
            Add set
          </button>
          {total > 0 && (
            <span className="text-xs text-fg-muted tnum">
              Total: {block.kind === "time" ? formatDuration(total) : `${total} reps`}
            </span>
          )}
        </div>
      </div>
    </section>
  );
}

function ExercisePicker({
  options,
  allNames,
  onPick,
  autoFocus,
}: {
  options: ExerciseOption[];
  allNames: string[];
  onPick: (opt: { id?: number; name: string; kind: ExerciseKind }) => void;
  autoFocus?: boolean;
}) {
  const id = useId();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const blurTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const q = query.trim().toLowerCase();
  const matches = (q ? options.filter((o) => o.name.toLowerCase().includes(q)) : options).slice(0, 8);
  const canCreate = q.length > 0 && !allNames.includes(q);
  const items: ({ type: "existing"; opt: ExerciseOption } | { type: "create"; kind: ExerciseKind })[] = [
    ...matches.map((opt) => ({ type: "existing" as const, opt })),
    ...(canCreate ? [{ type: "create" as const, kind: "reps" as const }, { type: "create" as const, kind: "time" as const }] : []),
  ];

  function choose(i: number) {
    const item = items[i];
    if (!item) return;
    if (item.type === "existing") onPick(item.opt);
    else onPick({ name: query.trim(), kind: item.kind });
    setQuery("");
    setActive(0);
    setOpen(false);
    inputRef.current?.blur();
    clearTimeout(blurTimer.current);
  }

  return (
    <div className="relative">
      <label htmlFor={id} className="sr-only">
        Add exercise
      </label>
      <div className="relative">
        <Icon name="plus" className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-fg-muted" />
        <input
          id={id}
          ref={inputRef}
          value={query}
          autoFocus={autoFocus}
          autoComplete="off"
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
            setOpen(true);
          }}
          onFocus={() => {
            clearTimeout(blurTimer.current);
            setOpen(true);
          }}
          onBlur={() => {
            blurTimer.current = setTimeout(() => setOpen(false), 150);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActive((a) => Math.min(a + 1, items.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActive((a) => Math.max(a - 1, 0));
            } else if (e.key === "Enter") {
              e.preventDefault();
              choose(active);
            } else if (e.key === "Escape") {
              setOpen(false);
            }
          }}
          role="combobox"
          aria-expanded={open}
          aria-controls={`${id}-list`}
          placeholder="Add exercise…"
          className="input h-10 border-dashed pl-8"
        />
      </div>
      {open && items.length > 0 && (
        <ul id={`${id}-list`} role="listbox" className="absolute inset-x-0 top-full z-20 mt-1 overflow-hidden rounded-md border border-border bg-bg py-1 shadow-xl">
          {!q && <li className="px-3 pt-1 pb-1.5 text-xs font-semibold text-fg-muted">Recent exercises</li>}
          {items.map((item, i) => (
            <li
              key={item.type === "existing" ? item.opt.id : `create-${item.kind}`}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => {
                e.preventDefault();
                choose(i);
              }}
              onMouseEnter={() => setActive(i)}
              className={`flex cursor-pointer items-center justify-between gap-2 px-3 py-2 text-sm ${i === active ? "bg-accent-subtle" : ""} ${item.type === "create" && (i === 0 || items[i - 1].type !== "create") && i > 0 ? "border-t border-border" : ""}`}
            >
              {item.type === "existing" ? (
                <>
                  <span>{item.opt.name}</span>
                  <span className="text-xs text-fg-muted">{item.opt.kind === "time" ? "time" : "reps"}</span>
                </>
              ) : (
                <>
                  <span>
                    Create <strong>“{query.trim()}”</strong>
                  </span>
                  <span className="text-xs text-fg-muted">{item.kind === "time" ? "timed (seconds)" : "reps"}</span>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
