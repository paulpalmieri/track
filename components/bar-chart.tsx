"use client";

import { useLayoutEffect, useRef, useState } from "react";

export type Bar = { key: string; /** short x-axis label */ label: string; /** tooltip heading */ title: string; value: number };

const PAD = { top: 10, right: 8, bottom: 22, left: 32 };

function step(max: number): number {
  const raw = max / 4;
  const mag = 10 ** Math.floor(Math.log10(Math.max(raw, 1)));
  return [1, 2, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw;
}

/** Single-series bar chart with hover tooltip and an optional dashed limit line. */
export function BarChart({
  bars,
  limit,
  unit,
  height = 200,
  labelEvery,
}: {
  bars: Bar[];
  limit?: number;
  /** e.g. ["cigarette", "cigarettes"] for the tooltip */
  unit: [string, string];
  height?: number;
  /** Show every Nth x label (auto when omitted). */
  labelEvery?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [hover, setHover] = useState<number | null>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    ro.observe(el);
    setWidth(el.getBoundingClientRect().width);
    return () => ro.disconnect();
  }, []);

  const max = Math.max(1, limit ?? 0, ...bars.map((b) => b.value));
  const s = step(max);
  const yMax = Math.ceil(max / s) * s;
  const innerW = Math.max(0, width - PAD.left - PAD.right);
  const innerH = height - PAD.top - PAD.bottom;
  const slot = bars.length ? innerW / bars.length : 0;
  const gap = slot > 6 ? 2 : slot > 3 ? 1 : 0;
  const barW = Math.max(1, slot - gap);
  const y = (v: number) => PAD.top + innerH - (v / yMax) * innerH;
  const every = labelEvery ?? Math.max(1, Math.ceil(bars.length / Math.max(1, Math.floor(innerW / 56))));
  const ticks = Array.from({ length: Math.round(yMax / s) + 1 }, (_, i) => i * s);
  const h = hover !== null ? bars[hover] : null;

  return (
    <div ref={ref} className="relative w-full" style={{ height }}>
      {width > 0 && (
        <svg
          width={width}
          height={height}
          className="block touch-pan-y"
          onPointerLeave={() => setHover(null)}
          role="img"
          aria-label="Bar chart"
        >
          {ticks.map((t) => (
            <g key={t}>
              <line x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} stroke="var(--chart-grid)" />
              <text x={PAD.left - 6} y={y(t)} dy="0.32em" textAnchor="end" className="tnum fill-fg-muted text-[11px]">
                {t}
              </text>
            </g>
          ))}
          {bars.map((b, i) => {
            const x = PAD.left + i * slot + gap / 2;
            const barH = b.value > 0 ? Math.max(2, (b.value / yMax) * innerH) : 0;
            return (
              <g key={b.key} onPointerEnter={() => setHover(i)} onPointerDown={() => setHover(i)}>
                {/* Full-height hit target, wider than the bar. */}
                <rect x={PAD.left + i * slot} y={PAD.top} width={slot} height={innerH} fill="transparent" />
                {barH > 0 && (
                  <rect
                    x={x}
                    y={y(0) - barH}
                    width={barW}
                    height={barH}
                    rx={Math.min(2, barW / 2)}
                    fill="var(--chart-line)"
                    opacity={hover === null || hover === i ? 1 : 0.55}
                  />
                )}
                {i % every === 0 && (
                  <text x={x + barW / 2} y={height - 6} textAnchor="middle" className="fill-fg-muted text-[11px]">
                    {b.label}
                  </text>
                )}
              </g>
            );
          })}
          {limit !== undefined && limit > 0 && (
            <g pointerEvents="none">
              <line x1={PAD.left} x2={width - PAD.right} y1={y(limit)} y2={y(limit)} stroke="var(--danger)" strokeDasharray="4 3" strokeWidth={1.5} />
              <text x={width - PAD.right} y={y(limit) - 4} textAnchor="end" className="fill-fg-muted text-[11px]">
                limit {limit}
              </text>
            </g>
          )}
        </svg>
      )}
      {h && hover !== null && (
        <div
          className="pointer-events-none absolute top-0 z-10 rounded-md border border-border bg-bg px-2.5 py-1.5 text-xs whitespace-nowrap shadow-lg"
          style={
            PAD.left + hover * slot > width / 2
              ? { right: width - (PAD.left + hover * slot) + 6 }
              : { left: PAD.left + (hover + 1) * slot + 6 }
          }
        >
          <div className="text-fg-muted">{h.title}</div>
          <div className="tnum font-semibold">
            {h.value} {h.value === 1 ? unit[0] : unit[1]}
          </div>
        </div>
      )}
    </div>
  );
}
