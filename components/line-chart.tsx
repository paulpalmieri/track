"use client";

import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { daysBetween, formatDay } from "@/lib/dates";
import { formatDuration } from "@/lib/format";

export type Point = { date: string; value: number };

type Props = {
  /** Raw observations, drawn as dots (and as the line when no `trend` is given). */
  points: Point[];
  /** Optional smoothed series drawn as the line (e.g. a moving average). */
  trend?: Point[];
  /** How values are formatted on the axis and in the tooltip. */
  unit: "kg" | "cm" | "reps" | "time" | "score";
  /** Fixed y-range, e.g. [1, 5] for ratings. */
  domain?: [number, number];
  height?: number;
  /** Labels used in the legend/tooltip when a trend is present. */
  labels?: { points: string; trend: string };
  /** Force the y-axis to include zero (counts) or fit tightly (body weight). */
  zeroBased?: boolean;
};

const PAD = { top: 12, right: 12, bottom: 24, left: 44 };

function niceTicks(min: number, max: number, integer: boolean, count = 4): number[] {
  if (min === max) {
    min -= 1;
    max += 1;
  }
  const raw = (max - min) / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const steps = integer ? [1, 2, 5, 10] : [1, 2, 2.5, 5, 10];
  let step = steps.map((m) => m * mag).find((s) => s >= raw) ?? raw;
  if (integer) step = Math.max(1, Math.round(step));
  const ticks = [];
  for (let v = Math.floor(min / step) * step; v <= max + step * 0.001; v += step) ticks.push(Number(v.toFixed(6)));
  if (ticks[ticks.length - 1] < max) ticks.push(ticks[ticks.length - 1] + step);
  return ticks;
}

const FORMATTERS: Record<Props["unit"], (v: number) => string> = {
  kg: (v) => v.toFixed(1),
  cm: (v) => v.toFixed(1),
  score: (v) => String(Math.round(v)),
  reps: (v) => String(Math.round(v)),
  time: (v) => formatDuration(v),
};

export function LineChart({ points, trend, unit, height = 220, labels, zeroBased = false, domain }: Props) {
  const format = FORMATTERS[unit];
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    ro.observe(el);
    setWidth(el.getBoundingClientRect().width);
    return () => ro.disconnect();
  }, []);

  const line = trend ?? points;

  const geo = useMemo(() => {
    if (!points.length || width === 0) return null;
    const first = points[0].date;
    const span = Math.max(1, daysBetween(first, points[points.length - 1].date));
    const values = [...points, ...(trend ?? [])].map((p) => p.value);
    let min = Math.min(...values);
    let max = Math.max(...values);
    if (zeroBased) min = 0;
    else {
      const pad = Math.max((max - min) * 0.1, 0.5);
      min -= pad;
      max += pad;
    }
    const ticks = domain
      ? Array.from({ length: domain[1] - domain[0] + 1 }, (_, i) => domain[0] + i)
      : niceTicks(min, max, unit !== "kg" && unit !== "cm");
    const yMin = domain ? domain[0] : zeroBased ? 0 : ticks[0];
    const yMax = domain ? domain[1] : ticks[ticks.length - 1];
    const innerW = width - PAD.left - PAD.right;
    const innerH = height - PAD.top - PAD.bottom;
    const x = (date: string) =>
      PAD.left + (points.length === 1 ? innerW / 2 : (daysBetween(first, date) / span) * innerW);
    const y = (v: number) => PAD.top + innerH - ((v - yMin) / (yMax - yMin || 1)) * innerH;
    // ~4 date labels evenly spaced across the range.
    const nLabels = Math.min(points.length, width < 420 ? 3 : 5);
    const xLabels =
      points.length === 1
        ? [points[0].date]
        : Array.from({ length: nLabels }, (_, i) => points[Math.round((i / (nLabels - 1)) * (points.length - 1))].date);
    return { x, y, ticks: ticks.filter((t) => t >= yMin && t <= yMax), xLabels: [...new Set(xLabels)], innerW };
  }, [points, trend, width, height, zeroBased, unit, domain]);

  const showYear = points.length > 0 && points[0].date.slice(0, 4) !== points[points.length - 1].date.slice(0, 4);

  function onMove(e: React.PointerEvent<SVGSVGElement>) {
    if (!geo) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    let best = 0;
    let bestDist = Infinity;
    points.forEach((p, i) => {
      const d = Math.abs(geo.x(p.date) - mx);
      if (d < bestDist) {
        bestDist = d;
        best = i;
      }
    });
    setHoverIdx(best);
  }

  const hovered = hoverIdx !== null ? points[hoverIdx] : null;
  const hoveredTrend = hovered && trend ? trend.find((t) => t.date === hovered.date) : undefined;

  return (
    <div>
      {trend && labels && (
        <div className="mb-2 flex items-center gap-4 text-xs text-fg-muted">
          <span className="flex items-center gap-1.5">
            <span className="inline-block size-2 rounded-full bg-[var(--chart-dot)]" />
            {labels.points}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-0.5 w-3 rounded-full bg-[var(--chart-line)]" />
            {labels.trend}
          </span>
        </div>
      )}
      <div ref={ref} className="relative w-full" style={{ height }}>
        {geo && (
          <svg
            width={width}
            height={height}
            className="block touch-pan-y"
            onPointerMove={onMove}
            onPointerDown={onMove}
            onPointerLeave={() => setHoverIdx(null)}
            role="img"
            aria-label="Progress chart"
          >
            {geo.ticks.map((t) => (
              <g key={t}>
                <line x1={PAD.left} x2={width - PAD.right} y1={geo.y(t)} y2={geo.y(t)} stroke="var(--chart-grid)" strokeWidth={1} />
                <text x={PAD.left - 8} y={geo.y(t)} dy="0.32em" textAnchor="end" className="tnum fill-fg-muted text-[11px]">
                  {format(t)}
                </text>
              </g>
            ))}
            {geo.xLabels.map((d, i) => (
              <text
                key={d}
                x={geo.x(d)}
                y={height - 6}
                textAnchor={geo.xLabels.length === 1 ? "middle" : i === 0 ? "start" : i === geo.xLabels.length - 1 ? "end" : "middle"}
                className="fill-fg-muted text-[11px]"
              >
                {formatDay(d, { year: showYear })}
              </text>
            ))}
            {line.length > 1 && (
              <path
                d={line.map((p, i) => `${i ? "L" : "M"}${geo.x(p.date).toFixed(1)},${geo.y(p.value).toFixed(1)}`).join("")}
                fill="none"
                stroke="var(--chart-line)"
                strokeWidth={2}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            )}
            {points.map((p) => (
              <circle
                key={p.date}
                cx={geo.x(p.date)}
                cy={geo.y(p.value)}
                r={points.length > 60 ? 2 : 3}
                fill={trend ? "var(--chart-dot)" : "var(--chart-line)"}
                stroke="var(--bg)"
                strokeWidth={points.length > 60 ? 0 : 1.5}
              />
            ))}
            {hovered && (
              <g pointerEvents="none">
                <line
                  x1={geo.x(hovered.date)}
                  x2={geo.x(hovered.date)}
                  y1={PAD.top}
                  y2={height - PAD.bottom}
                  stroke="var(--fg-muted)"
                  strokeDasharray="3 3"
                  strokeWidth={1}
                />
                <circle cx={geo.x(hovered.date)} cy={geo.y(hovered.value)} r={5} fill={trend ? "var(--chart-dot)" : "var(--chart-line)"} stroke="var(--bg)" strokeWidth={2} />
                {hoveredTrend && (
                  <circle cx={geo.x(hovered.date)} cy={geo.y(hoveredTrend.value)} r={4} fill="var(--chart-line)" stroke="var(--bg)" strokeWidth={2} />
                )}
              </g>
            )}
          </svg>
        )}
        {geo && hovered && (
          <div
            className="pointer-events-none absolute top-0 z-10 rounded-md border border-border bg-bg px-2.5 py-1.5 text-xs shadow-lg"
            style={
              geo.x(hovered.date) > width / 2
                ? { right: width - geo.x(hovered.date) + 10 }
                : { left: geo.x(hovered.date) + 10 }
            }
          >
            <div className="text-fg-muted">{formatDay(hovered.date, { weekday: true, year: true })}</div>
            <div className="tnum font-semibold">
              {trend && labels ? `${labels.points}: ` : ""}
              {format(hovered.value)}
            </div>
            {hoveredTrend && labels && (
              <div className="tnum text-fg-muted">
                {labels.trend}: {format(hoveredTrend.value)}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
