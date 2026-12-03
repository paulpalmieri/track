import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "./icons";

/** Sticky page header: optional back link, centered title, optional action on the right. */
export function TopBar({ title, back, action }: { title: ReactNode; back?: { href: string; label: string }; action?: ReactNode }) {
  return (
    <header className="sticky top-0 z-20 border-b border-border bg-bg/95 pt-[env(safe-area-inset-top)] backdrop-blur">
      <div className="grid h-12 grid-cols-[1fr_auto_1fr] items-center gap-2 px-2">
        <div className="min-w-0">
          {back && (
            <Link transitionTypes={["nav-back"]} href={back.href} className="inline-flex h-10 max-w-full items-center gap-0.5 rounded-md pr-2 text-accent">
              <Icon name="chevronLeft" className="size-5" />
              <span className="truncate">{back.label}</span>
            </Link>
          )}
        </div>
        <h1 className="max-w-[55vw] truncate text-center text-base font-semibold sm:max-w-xs">{title}</h1>
        <div className="flex min-w-0 justify-end gap-1">{action}</div>
      </div>
    </header>
  );
}

/** Standard page body below a TopBar. */
export function Page({ children }: { children: ReactNode }) {
  return <main className="animate-content space-y-6 px-4 pt-4 pb-8">{children}</main>;
}

/** Small uppercase section heading with an optional right-side link. */
export function Section({ title, action, children }: { title: ReactNode; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="min-w-0">
      <div className="mb-2 flex items-baseline justify-between gap-2 px-1">
        <h2 className="text-xs font-semibold tracking-wide text-fg-muted uppercase">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}
