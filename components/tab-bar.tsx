"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "./icons";

const TABS: { href: string; label: string; icon: IconName; match: (p: string) => boolean }[] = [
  { href: "/", label: "Today", icon: "today", match: (p) => p === "/" || p.startsWith("/log") || p.startsWith("/workouts") },
  { href: "/stats", label: "Stats", icon: "graph", match: (p) => p.startsWith("/stats") || p.startsWith("/exercises") },
  { href: "/settings", label: "Settings", icon: "sliders", match: (p) => p.startsWith("/settings") },
];

export function TabBar() {
  return <TabBarLinks pathname={usePathname()} />;
}

/** Bottom navigation. Rendered without an active tab in the static shell, then hydrated. */
export function TabBarLinks({ pathname }: { pathname: string | null }) {
  return (
    <nav
      aria-label="Main"
      style={{ viewTransitionName: "tab-bar" }}
      className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-bg/95 pb-[env(safe-area-inset-bottom)] backdrop-blur"
    >
      <div className="mx-auto grid h-14 max-w-xl grid-cols-3">
        {TABS.map((t) => {
          const active = pathname !== null && t.match(pathname);
          return (
            <Link
              key={t.href}
              href={t.href}
              transitionTypes={["tab"]}
              prefetch
              aria-current={active ? "page" : undefined}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${active ? "text-fg" : "text-fg-muted"}`}
            >
              <Icon name={t.icon} className={`size-5 ${active ? "text-accent" : ""}`} />
              {t.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
