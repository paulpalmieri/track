/** Tiny inline bar sparkline (no axes), e.g. the last 14 days. */
export function MiniBars({ values, tone = "accent" }: { values: number[]; tone?: "accent" | "orange" | "brown" | "green" }) {
  const max = Math.max(1, ...values);
  const color = { accent: "bg-accent", orange: "bg-[var(--orange-3)]", brown: "bg-[var(--brown-3)]", green: "bg-[var(--grid-3)]" }[tone];
  return (
    <span className="flex h-8 w-[84px] shrink-0 items-end gap-[2px]" aria-hidden="true">
      {values.map((v, i) => (
        <span key={i} className={`flex-1 rounded-[1px] ${v ? color : "bg-bg-inset"}`} style={{ height: v ? `${Math.max(12, (v / max) * 100)}%` : "12%" }} />
      ))}
    </span>
  );
}
