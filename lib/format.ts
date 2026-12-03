import type { ExerciseKind } from "./db/schema";

/** 45 -> "45s", 90 -> "1:30", 3725 -> "1:02:05" */
export function formatDuration(totalSeconds: number): string {
  const s = Math.round(totalSeconds);
  if (s < 60) return `${s}s`;
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(s % 60).padStart(2, "0");
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${sec}` : `${m}:${sec}`;
}

export function formatValue(value: number, kind: ExerciseKind): string {
  return kind === "time" ? formatDuration(value) : String(value);
}

export function formatValueWithUnit(value: number, kind: ExerciseKind): string {
  return kind === "time" ? formatDuration(value) : `${value} rep${value === 1 ? "" : "s"}`;
}

/** Compact set summary: [20,20,20] -> "3×20", [20,18,15] -> "20, 18, 15" */
export function formatSets(values: number[], kind: ExerciseKind): string {
  if (values.length > 1 && values.every((v) => v === values[0])) {
    return `${values.length}×${formatValue(values[0], kind)}`;
  }
  return values.map((v) => formatValue(v, kind)).join(", ");
}

export function formatKg(kg: number): string {
  return `${kg.toFixed(1)} kg`;
}

/**
 * Parses a set value. Accepts integers (reps or seconds), "1:30", "90s", "2m", "1m30s".
 * Returns null when it can't be parsed into a positive integer.
 */
export function parseSetValue(input: string | number): number | null {
  if (typeof input === "number") {
    return Number.isFinite(input) && input > 0 ? Math.round(input) : null;
  }
  const v = input.trim().toLowerCase();
  if (!v) return null;
  let m = v.match(/^(\d+):([0-5]?\d)$/);
  if (m) return pos(Number(m[1]) * 60 + Number(m[2]));
  m = v.match(/^(?:(\d+)\s*m(?:in)?)?\s*(?:(\d+)\s*s(?:ec)?)?$/);
  if (m && (m[1] || m[2])) return pos(Number(m[1] ?? 0) * 60 + Number(m[2] ?? 0));
  if (/^\d+$/.test(v)) return pos(Number(v));
  return null;
}

function pos(n: number): number | null {
  return Number.isFinite(n) && n > 0 ? n : null;
}

/** 0.73 -> "+0.7", -2.1 -> "−2.1" (true minus sign), 0 -> "±0.0" */
export function formatSigned(n: number, digits = 1): string {
  const r = Number(n.toFixed(digits));
  if (r === 0) return `±${(0).toFixed(digits)}`;
  return `${r > 0 ? "+" : "−"}${Math.abs(r).toFixed(digits)}`;
}
