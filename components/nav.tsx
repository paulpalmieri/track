"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "./icons";

const TABS: { href: string; label: string; icon: IconName }[] = [
  { href: "/", label: "Overview", icon: "graph" },
  { href: "/workouts", label: "Workouts", icon: "history" },
  { href: "/exercises", label: "Exercises", icon: "list" },
  { href: "/habits", label: "Habits", icon: "repeat" },
  { href: "/body", label: "Body", icon: "pulse" },
  { href: "/mood", label: "Mood", icon: "smile" },
];

export function Nav() {
  return <NavLinks pathname={usePathname()} />;
}

/** Rendered without an active tab in the static shell, then hydrated with the real pathname. */
export function NavLinks({ pathname }: { pathname: string | null }) {
  return (
    <nav className="-mb-px flex gap-1 overflow-x-auto [scrollbar-width:none]" aria-label="Main">
      {TABS.map((tab) => {
        const active = pathname !== null && (tab.href === "/" ? pathname === "/" : pathname.startsWith(tab.href));
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? "page" : undefined}
            className={`relative flex shrink-0 items-center gap-2 px-0.5 pt-1 pb-2.5 text-sm sm:px-2 ${
              active ? "font-semibold text-fg" : "text-fg-muted hover:text-fg"
            }`}
          >
            <span className="flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-bg-inset">
              <Icon name={tab.icon} className="hidden size-4 text-fg-muted sm:block" />
              {tab.label}
            </span>
            {active && <span className="absolute inset-x-0.5 bottom-0 sm:inset-x-2 h-0.5 rounded-full bg-[#fd8c73]" />}
          </Link>
        );
      })}
    </nav>
  );
}
