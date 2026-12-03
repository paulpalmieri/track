"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useOptimistic, useState, useTransition } from "react";
import { logEvent, removeEvent, removeWaist, removeWeight, restoreEvent, saveWaist, saveWeight, undoEvent, type ActionState } from "@/app/actions";
import { addDays, daysBetween, formatDay, formatElapsed, timeOf } from "@/lib/dates";
import { COUNTERS, ENERGY_LABELS, isCounterKind, MOOD_LABELS, TRACKERS, type CounterKind, type LimitPeriod, type TrackerId } from "@/lib/trackers";
import { RefreshIfStale } from "./freshness";
import { Icon } from "./icons";
import { MoodPicker } from "./mood-picker";
import { Sheet } from "./sheet";
import { useToast } from "./toast";

export type TodayEvent = { id: number; kind: CounterKind; at: string | null };
export type CounterInfo = { day: number; week: number; period: LimitPeriod; limit?: number; lastAt: string | null };
type Measure = { value?: number; last?: { date: string; value: number } };
type Mood = { mood: number | null; energy: number | null; note: string | null };

export type TodayProps = {
  date: string;
  today: string;
  now: number;
  trackers: TrackerId[];
  events: TodayEvent[];
  counters: Record<CounterKind, CounterInfo>;
  workouts: { id: number; summary: string }[];
  workoutsThisWeek: number;
  weight: Measure;
  waist: Measure;
  mood: Mood | null;
};

type Op = { type: "add"; event: TodayEvent } | { type: "remove"; id: number };

export function TodayView(p: TodayProps) {
  const toast = useToast();
  const [, startTransition] = useTransition();
  const [events, apply] = useOptimistic(p.events, (list: TodayEvent[], op: Op) =>
    op.type === "add" ? [op.event, ...list] : list.filter((e) => e.id !== op.id),
  );
  const now = useNow(p.now);
  const isToday = p.date === p.today;

  function log(kind: CounterKind) {
    navigator.vibrate?.(10);
    startTransition(async () => {
      apply({ type: "add", event: { id: -Date.now(), kind, at: isToday ? new Date().toISOString() : null } });
      const res = await logEvent(kind, p.date);
      if ("error" in res) {
        toast({ message: res.error });
        return;
      }
      toast({
        message: `${COUNTERS[kind].label} added${res.time ? ` at ${res.time}` : ""}`,
        action: {
          label: "Undo",
          onClick: () =>
            startTransition(async () => {
              apply({ type: "remove", id: res.id });
              await undoEvent(res.id);
            }),
        },
      });
    });
  }

  function remove(e: TodayEvent) {
    startTransition(async () => {
      apply({ type: "remove", id: e.id });
      const deleted = await removeEvent(e.id);
      if (!deleted) return;
      toast({
        message: `${COUNTERS[e.kind].label}${e.at ? ` (${timeOf(new Date(e.at))})` : ""} deleted`,
        action: {
          label: "Undo",
          onClick: () =>
            startTransition(async () => {
              apply({ type: "add", event: e });
              await restoreEvent(deleted);
            }),
        },
      });
    });
  }

  const sorted = [...events].sort((a, b) => (b.at ?? "").localeCompare(a.at ?? "") || b.id - a.id);

  return (
    <>
      <RefreshIfStale renderedAt={p.now} />
      <DayNav date={p.date} today={p.today} />
      <main className="animate-content space-y-6 px-4 pt-4 pb-8">
        {p.trackers.length === 0 ? (
          <p className="box px-4 py-8 text-center text-sm text-fg-muted">
            Nothing to track yet.{" "}
            <Link transitionTypes={["nav-forward"]} href="/settings" className="text-accent">
              Choose trackers
            </Link>
          </p>
        ) : (
          <div className="grid grid-flow-dense grid-cols-2 gap-3">
            {p.trackers.map((id) => {
              if (isCounterKind(id)) {
                const c = p.counters[id];
                const day = events.filter((e) => e.kind === id).length;
                const lastAt = events.filter((e) => e.kind === id && e.at).map((e) => e.at!).sort().at(-1) ?? c.lastAt;
                return (
                  <CounterTile
                    key={id}
                    kind={id}
                    count={c.period === "week" ? c.week - c.day + day : day}
                    info={c}
                    last={isToday && lastAt ? new Date(lastAt) : null}
                    now={now}
                    isToday={isToday}
                    onLog={() => log(id)}
                  />
                );
              }
              if (id === "workout") return <WorkoutTile key={id} date={p.date} today={p.today} workouts={p.workouts} thisWeek={p.workoutsThisWeek} />;
              if (id === "weight" || id === "waist") return <MeasureTile key={id} kind={id} date={p.date} measure={p[id]} />;
              if (id === "mood") return <MoodTile key={id} date={p.date} mood={p.mood} />;
              return null;
            })}
          </div>
        )}

        <section>
          <h2 className="mb-2 px-1 text-xs font-semibold tracking-wide text-fg-muted uppercase">
            Entries <span className="tnum">· {events.length}</span>
          </h2>
          {sorted.length === 0 ? (
            <p className="box px-4 py-6 text-center text-sm text-fg-muted">Nothing counted {isToday ? "today" : "this day"}.</p>
          ) : (
            <ul className="box divide-y divide-border">
              {sorted.map((e) => (
                <li key={e.id} className={`flex h-12 items-center gap-3 pr-1 pl-4 ${e.id < 0 ? "animate-row" : ""}`}>
                  <span className="w-11 text-sm text-fg-muted tnum">{e.at ? timeOf(new Date(e.at)) : "—"}</span>
                  <Icon name={e.kind} className="text-fg-muted" />
                  <span className="flex-1 text-sm">{COUNTERS[e.kind].label}</span>
                  <button
                    type="button"
                    onClick={() => remove(e)}
                    disabled={e.id < 0}
                    className="btn btn-invisible size-10 px-0 hover:text-danger"
                    aria-label={`Delete ${COUNTERS[e.kind].singular}${e.at ? ` at ${timeOf(new Date(e.at))}` : ""}`}
                  >
                    <Icon name="trash" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </>
  );
}

/** Ticks every 30s so "25m ago" stays current while the app is open. */
function useNow(initial: number): number {
  const [now, setNow] = useState(initial);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);
  return Math.max(now, initial);
}

function dayHref(date: string, today: string) {
  return date >= today ? "/" : `/?date=${date}`;
}

function DayNav({ date, today }: { date: string; today: string }) {
  const router = useRouter();
  const diff = daysBetween(date, today);
  const title =
    diff === 0
      ? "Today"
      : diff === 1
        ? "Yesterday"
        : diff < 7
          ? new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", { weekday: "long", timeZone: "UTC" })
          : formatDay(date, { year: date.slice(0, 4) !== today.slice(0, 4) });
  return (
    <header className="sticky top-0 z-20 border-b border-border bg-bg/95 pt-[env(safe-area-inset-top)] backdrop-blur">
      <div className="flex h-14 items-center gap-1 px-2">
        <Link transitionTypes={["nav-back"]} href={dayHref(addDays(date, -1), today)} className="btn btn-invisible size-11 px-0" aria-label="Previous day">
          <Icon name="chevronLeft" className="size-5" />
        </Link>
        <label className="relative flex flex-1 flex-col items-center leading-tight">
          <span className="text-base font-semibold">{title}</span>
          <span className="text-xs text-fg-muted">{formatDay(date, { weekday: true, year: date.slice(0, 4) !== today.slice(0, 4) })}</span>
          <input
            type="date"
            value={date}
            max={today}
            onChange={(e) => {
              const v = e.target.value;
              if (v && v !== date) router.push(dayHref(v, today), { transitionTypes: [v < date ? "nav-back" : "nav-forward"] });
            }}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            aria-label="Pick a day"
          />
        </label>
        {date < today ? (
          <Link transitionTypes={["nav-forward"]} href={dayHref(addDays(date, 1), today)} className="btn btn-invisible size-11 px-0" aria-label="Next day">
            <Icon name="chevronRight" className="size-5" />
          </Link>
        ) : (
          <span className="size-11" />
        )}
      </div>
    </header>
  );
}

const tile = "box relative flex flex-col overflow-hidden p-3 text-left select-none touch-manipulation transition-transform duration-150 active:scale-[0.97]";

function TileLabel({ id, children }: { id: TrackerId; children?: React.ReactNode }) {
  return (
    <span className="flex w-full min-w-0 items-center gap-1.5 text-sm font-medium text-fg-muted">
      <Icon name={TRACKERS[id].icon} />
      <span className="truncate">{TRACKERS[id].label}</span>
      {children}
    </span>
  );
}

function CounterTile({
  kind,
  count,
  info,
  last,
  now,
  isToday,
  onLog,
}: {
  kind: CounterKind;
  count: number;
  info: CounterInfo;
  last: Date | null;
  now: number;
  isToday: boolean;
  onLog: () => void;
}) {
  const over = info.limit !== undefined && count > info.limit;
  // Bump the number when it changes (not on first render).
  const [prev, setPrev] = useState(count);
  const [bumps, setBumps] = useState(0);
  if (prev !== count) {
    setPrev(count);
    setBumps((b) => b + 1);
  }
  const sub = [
    info.period === "week" ? "this week" : null,
    !isToday ? "tap to add" : last ? `${timeOf(last)} · ${now - last.getTime() < 60_000 ? "just now" : `${formatElapsed(now - last.getTime())} ago`}` : null,
  ].filter(Boolean);
  return (
    <button type="button" onClick={onLog} className={`${tile} h-28 active:bg-bg-inset`} aria-label={`Add one ${COUNTERS[kind].singular}`}>
      <TileLabel id={kind}>
        <Icon name="plus" className="ml-auto text-accent" />
      </TileLabel>
      <span className="mt-auto text-3xl leading-none font-semibold tnum">
        <span key={bumps} className={bumps ? "animate-bump" : undefined}>
          {count}
        </span>
        {info.limit !== undefined && <span className={`text-lg font-normal ${over ? "text-danger" : "text-fg-muted"}`}> / {info.limit}</span>}
      </span>
      <span className="mt-1.5 h-4 truncate text-xs text-fg-muted tnum">{sub.join(" · ")}</span>
      {info.limit !== undefined && info.limit > 0 && (
        <span className="absolute inset-x-0 bottom-0 h-1 bg-bg-inset" aria-hidden="true">
          <span className={`block h-full ${over ? "bg-danger" : "bg-accent"}`} style={{ width: `${Math.min(100, (count / info.limit) * 100)}%` }} />
        </span>
      )}
    </button>
  );
}

function WorkoutTile({ date, today, workouts, thisWeek }: { date: string; today: string; workouts: TodayProps["workouts"]; thisWeek: number }) {
  const logHref = date === today ? "/log" : `/log?date=${date}`;
  const week = <span className="ml-auto text-xs font-normal tnum">{thisWeek} this week</span>;
  if (!workouts.length) {
    return (
      <Link transitionTypes={["nav-forward"]} href={logHref} className={`${tile} col-span-2 gap-2 active:bg-bg-inset`}>
        <TileLabel id="workout">{week}</TileLabel>
        <span className="flex items-center gap-1.5 text-base font-semibold text-accent">
          <Icon name="plus" /> Log workout
        </span>
      </Link>
    );
  }
  return (
    <div className={`${tile} col-span-2 p-0`}>
      <div className="flex items-center gap-2 pt-3 pr-1 pl-3">
        <TileLabel id="workout">{week}</TileLabel>
      </div>
      <ul className="mt-1">
        {workouts.map((w) => (
          <li key={w.id}>
            <Link transitionTypes={["nav-forward"]} href={`/workouts/${w.id}`} className="flex items-center gap-2 px-3 py-2 active:bg-bg-inset">
              <span className="line-clamp-2 flex-1 text-sm">{w.summary}</span>
              <Icon name="chevronRight" className="text-fg-muted" />
            </Link>
          </li>
        ))}
      </ul>
      <Link transitionTypes={["nav-forward"]} href={logHref} className="flex items-center gap-1.5 border-t border-border px-3 py-2.5 text-sm font-medium text-accent active:bg-bg-inset">
        <Icon name="plus" /> Add another
      </Link>
    </div>
  );
}

const MEASURES = {
  weight: { unit: "kg", field: "kg", save: saveWeight, remove: removeWeight, placeholder: "75.0" },
  waist: { unit: "cm", field: "cm", save: saveWaist, remove: removeWaist, placeholder: "85.0" },
} as const;

function MeasureTile({ kind, date, measure }: { kind: "weight" | "waist"; date: string; measure: Measure }) {
  const [open, setOpen] = useState(false);
  const m = MEASURES[kind];
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={`${tile} h-28 active:bg-bg-inset`}>
        <TileLabel id={kind}>
          <Icon name={measure.value === undefined ? "plus" : "pencil"} className="ml-auto text-accent" />
        </TileLabel>
        <span className="mt-auto text-3xl leading-none font-semibold tnum">
          {measure.value !== undefined ? measure.value.toFixed(1) : <span className="text-fg-muted">–</span>}
          <span className="text-lg font-normal text-fg-muted"> {m.unit}</span>
        </span>
        <span className="mt-1.5 h-4 truncate text-xs text-fg-muted tnum">
          {measure.last ? `last ${measure.last.value.toFixed(1)} · ${formatDay(measure.last.date)}` : "tap to add"}
        </span>
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title={`${TRACKERS[kind].label} · ${formatDay(date, { weekday: true })}`}>
        <MeasureForm kind={kind} date={date} measure={measure} onDone={() => setOpen(false)} />
      </Sheet>
    </>
  );
}

export function MeasureForm({ kind, date, measure, onDone }: { kind: "weight" | "waist"; date: string; measure: Measure; onDone: () => void }) {
  const m = MEASURES[kind];
  const [state, action, pending] = useActionState<ActionState, FormData>(async (prev, fd) => {
    const res = await m.save(prev, fd);
    if (res?.ok) onDone();
    return res;
  }, null);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="date" value={date} />
      <div className="relative">
        <input
          name={m.field}
          inputMode="decimal"
          defaultValue={measure.value ?? ""}
          placeholder={measure.last?.value.toFixed(1) ?? m.placeholder}
          required
          autoFocus
          autoComplete="off"
          aria-label={`${TRACKERS[kind].label} in ${m.unit}`}
          className="input h-12 pr-12 text-2xl tnum"
        />
        <span className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-fg-muted">{m.unit}</span>
      </div>
      {state?.error && <p className="text-sm text-danger">{state.error}</p>}
      <div className="flex gap-2">
        {measure.value !== undefined && (
          <button
            type="submit"
            formAction={async (fd) => {
              await m.remove(fd);
              onDone();
            }}
            formNoValidate
            className="btn btn-danger h-11 px-4"
          >
            <Icon name="trash" /> Delete
          </button>
        )}
        <button type="submit" disabled={pending} className="btn btn-primary h-11 flex-1 text-base">
          {pending ? "Saving…" : "Save"}
        </button>
      </div>
    </form>
  );
}

function MoodTile({ date, mood }: { date: string; mood: Mood | null }) {
  const [open, setOpen] = useState(false);
  const empty = !mood?.mood && !mood?.energy;
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={`${tile} col-span-2 gap-2 active:bg-bg-inset`}>
        <TileLabel id="mood">
          <Icon name={empty ? "plus" : "pencil"} className="ml-auto text-accent" />
        </TileLabel>
        {empty ? (
          <span className="text-base font-semibold text-accent">How are you feeling?</span>
        ) : (
          <span className="flex gap-6 text-sm">
            <span>
              <span className="text-fg-muted">Mood </span>
              <span className="font-semibold">{mood?.mood ? `${mood.mood} · ${MOOD_LABELS[mood.mood - 1]}` : "—"}</span>
            </span>
            <span>
              <span className="text-fg-muted">Energy </span>
              <span className="font-semibold">{mood?.energy ? `${mood.energy} · ${ENERGY_LABELS[mood.energy - 1]}` : "—"}</span>
            </span>
          </span>
        )}
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title={`Check-in · ${formatDay(date, { weekday: true })}`}>
        <MoodPicker date={date} initial={mood} withNote />
        <button type="button" onClick={() => setOpen(false)} className="btn btn-primary mt-4 h-11 w-full text-base">
          Done
        </button>
      </Sheet>
    </>
  );
}
