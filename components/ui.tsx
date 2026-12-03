import type { ReactNode } from "react";

export function Blankslate({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="box flex flex-col items-center px-6 py-12 text-center">
      <h3 className="text-xl font-semibold">{title}</h3>
      {children && <p className="mt-2 max-w-sm text-sm text-fg-muted">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: ReactNode }) {
  return (
    <div className="min-w-0 px-4 py-3">
      <div className="text-xs text-fg-muted">{label}</div>
      <div className="tnum mt-0.5 truncate text-xl font-semibold">{value}</div>
      {hint && <div className="tnum mt-0.5 truncate text-xs text-fg-muted">{hint}</div>}
    </div>
  );
}

export function StatRow({ children }: { children: ReactNode }) {
  return (
    <div className="box grid grid-cols-2 [&>*:nth-child(even)]:border-l [&>*:nth-child(even)]:border-border [&>*:nth-child(n+3)]:border-t [&>*:nth-child(n+3)]:border-border">
      {children}
    </div>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-md bg-bg-inset ${className}`} />;
}

export function Label({ children, tone = "default" }: { children: ReactNode; tone?: "default" | "accent" | "success" }) {
  const tones = {
    default: "border-border text-fg-muted",
    accent: "border-accent/40 text-accent",
    success: "border-success-fg/40 text-success-fg",
  };
  return (
    <span className={`inline-flex items-center rounded-full border px-2 text-xs leading-[18px] font-medium ${tones[tone]}`}>
      {children}
    </span>
  );
}

export function FormSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-14 w-44" />
      <Skeleton className="h-10" />
      <Skeleton className="h-16" />
    </div>
  );
}
