// Dates are stored as local calendar days ("YYYY-MM-DD"). All arithmetic is done in UTC
// on those strings so it never shifts across timezones.

export const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isValidTimeZone(tz: string | undefined | null): tz is string {
  if (!tz) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

export function todayIn(timeZone: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function toUtc(day: string): Date {
  return new Date(`${day}T00:00:00Z`);
}

export function addDays(day: string, n: number): string {
  const d = toUtc(day);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function daysBetween(a: string, b: string): number {
  return Math.round((toUtc(b).getTime() - toUtc(a).getTime()) / 86_400_000);
}

/** 0 = Sunday ... 6 = Saturday */
export function dayOfWeek(day: string): number {
  return toUtc(day).getUTCDay();
}

/** Monday of the week containing `day`. */
export function startOfWeek(day: string): string {
  return addDays(day, -((dayOfWeek(day) + 6) % 7));
}

export function formatDay(day: string, opts: { weekday?: boolean; year?: boolean } = {}): string {
  return toUtc(day).toLocaleDateString("en-US", {
    timeZone: "UTC",
    month: "short",
    day: "numeric",
    ...(opts.weekday ? { weekday: "short" } : {}),
    ...(opts.year ? { year: "numeric" } : {}),
  });
}

export function relativeDay(day: string, today: string): string {
  const diff = daysBetween(day, today);
  if (diff === 0) return "today";
  if (diff === 1) return "yesterday";
  if (diff > 1 && diff < 7) return `${diff} days ago`;
  return formatDay(day, { year: day.slice(0, 4) !== today.slice(0, 4) });
}
