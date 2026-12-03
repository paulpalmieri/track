"use client";

import { useState } from "react";
import { formatDay } from "@/lib/dates";
import { TRACKERS } from "@/lib/trackers";
import { Icon } from "./icons";
import { MoodPicker } from "./mood-picker";
import { Sheet } from "./sheet";
import { MeasureForm } from "./today";

const trigger = "btn btn-invisible size-10 px-0 text-accent";

/** Top-bar "+" that opens the weight/waist sheet for today. */
export function MeasureButton({ kind, date, value, last }: { kind: "weight" | "waist"; date: string; value?: number; last?: { date: string; value: number } }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={trigger} onClick={() => setOpen(true)} aria-label={`Log ${TRACKERS[kind].label.toLowerCase()}`}>
        <Icon name={value === undefined ? "plus" : "pencil"} className="size-5" />
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title={`${TRACKERS[kind].label} · ${formatDay(date, { weekday: true })}`}>
        <MeasureForm kind={kind} date={date} measure={{ value, last }} onDone={() => setOpen(false)} />
      </Sheet>
    </>
  );
}

export function MoodButton({ date, mood }: { date: string; mood: { mood: number | null; energy: number | null; note: string | null } | null }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={trigger} onClick={() => setOpen(true)} aria-label="Check in">
        <Icon name={mood ? "pencil" : "plus"} className="size-5" />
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
