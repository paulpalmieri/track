"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { addDays, formatDay, startOfWeek } from "@/lib/dates";

export type GridDay = { date: string; count: number; /** extra tooltip text, e.g. "in 2 workouts" */ detail?: string };
type Day = GridDay;

const CELL = 11;
const GAP = 3;
const STEP = CELL + GAP;
const LEFT = 30;
const TOP = 18;
const WEEKS = 53;
const ROW_LABELS: Record<number, string> = { 0: "Mon", 2: "Wed", 4: "Fri" };

function level(count: number, scaleMax: number): number {
  if (count <= 0) return 0;
  const q = count / scaleMax;
  return q <= 0.25 ? 1 : q <= 0.5 ? 2 : q <= 0.75 ? 3 : 4;
}

type Palette = "green" | "orange" | "brown";

/** GitHub-style contribution grid: one cell per day, Monday-first rows, last 53 weeks. */
export function ActivityGrid({
  today,
  days,
  unit = ["set", "sets"],
  palette = "green",
  minScale = 10,
}: {
  today: string;
  days: Day[];
  unit?: [string, string];
  palette?: Palette;
  /** Count that maps to the darkest shade at minimum (avoids one small day looking maxed out). */
  minScale?: number;
}) {
  const color = (l: number) => (l === 0 ? "var(--grid-0)" : palette === "green" ? `var(--grid-${l})` : `var(--${palette}-${l})`);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<{ day: Day; x: number; y: number } | null>(null);

  const { cells, months, width, height } = useMemo(() => {
    const byDate = new Map(days.map((d) => [d.date, d]));
    const start = addDays(startOfWeek(today), -(WEEKS - 1) * 7);
    const scaleMax = Math.max(minScale, ...days.map((d) => d.count));
    const cells: { day: Day; x: number; y: number; level: number }[] = [];
    const months: { label: string; x: number }[] = [];
    let lastMonth = "";
    for (let w = 0; w < WEEKS; w++) {
      const weekStart = addDays(start, w * 7);
      const month = weekStart.slice(0, 7);
      if (month !== lastMonth) {
        // Skip a label that would collide with the previous one.
        if (!months.length || LEFT + w * STEP - months[months.length - 1].x >= STEP * 3) {
          months.push({ label: formatDay(weekStart).split(" ")[0], x: LEFT + w * STEP });
        }
        lastMonth = month;
      }
      for (let d = 0; d < 7; d++) {
        const date = addDays(weekStart, d);
        if (date > today) break;
        const day = byDate.get(date) ?? { date, count: 0 };
        cells.push({ day, x: LEFT + w * STEP, y: TOP + d * STEP, level: level(day.count, scaleMax) });
      }
    }
    return { cells, months, width: LEFT + WEEKS * STEP, height: TOP + 7 * STEP };
  }, [today, days, minScale]);

  // Tooltip position is stored relative to the visible area (accounts for horizontal scroll).
  const show = (c: { day: Day; x: number; y: number }) =>
    setHover({ day: c.day, x: c.x - (scrollRef.current?.scrollLeft ?? 0), y: c.y });

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollLeft = el.scrollWidth; // show the most recent weeks on narrow screens
  }, []);

  return (
    <div className="relative">
      <div ref={scrollRef} className="overflow-x-auto pb-1" onMouseLeave={() => setHover(null)} onScroll={() => setHover(null)}>
        <svg width={width} height={height} className="block" role="img" aria-label="Activity over the last year">
          {months.map((m) => (
            <text key={m.x} x={m.x} y={10} className="fill-fg text-[11px]">
              {m.label}
            </text>
          ))}
          {Object.entries(ROW_LABELS).map(([row, label]) => (
            <text key={row} x={0} y={TOP + Number(row) * STEP + 9} className="fill-fg-muted text-[11px]">
              {label}
            </text>
          ))}
          {cells.map((c) => (
            <rect
              key={c.day.date}
              x={c.x}
              y={c.y}
              width={CELL}
              height={CELL}
              rx={2}
              fill={color(c.level)}
              stroke="var(--border-muted)"
              strokeOpacity={c.level === 0 ? 0.6 : 0.25}
              strokeWidth={1}
              tabIndex={-1}
              onMouseEnter={() => show(c)}
              onClick={() => show(c)}
            />
          ))}
        </svg>
      </div>
      {hover && <GridTooltip hover={hover} unit={unit} />}
      <div className="mt-2 flex items-center justify-end gap-1 text-xs text-fg-muted">
        <span className="mr-1">Less</span>
        {[0, 1, 2, 3, 4].map((l) => (
          <span key={l} className="inline-block size-[11px] rounded-[2px]" style={{ background: color(l), outline: "1px solid var(--border-muted)", outlineOffset: -1 }} />
        ))}
        <span className="ml-1">More</span>
      </div>
    </div>
  );
}

function GridTooltip({ hover, unit }: { hover: { day: Day; x: number; y: number }; unit: [string, string] }) {
  const { day } = hover;
  const on = formatDay(day.date, { weekday: true });
  const text =
    day.count === 0
      ? `No ${unit[1]} on ${on}`
      : `${day.count} ${day.count === 1 ? unit[0] : unit[1]}${day.detail ? ` ${day.detail}` : ""} on ${on}`;
  return (
    <div
      className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-md bg-[#25292e] px-2 py-1 text-xs whitespace-nowrap text-white shadow-lg"
      style={{ left: hover.x + CELL / 2, top: hover.y - 6 }}
      role="tooltip"
    >
      {text}
    </div>
  );
}
