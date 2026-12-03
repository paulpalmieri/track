"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { Icon, type IconName } from "./icons";

const TABS: { href: string; label: string; icon: IconName; match: (p: string) => boolean }[] = [
  { href: "/", label: "Today", icon: "today", match: (p) => p === "/" || p.startsWith("/log") || p.startsWith("/workouts") },
  { href: "/stats", label: "Stats", icon: "graph", match: (p) => p.startsWith("/stats") || p.startsWith("/exercises") },
  { href: "/settings", label: "Settings", icon: "sliders", match: (p) => p.startsWith("/settings") },
];

export function TabBar() {
  const ref = useRef<HTMLElement>(null);
  useTapsDuringTransitions(ref);
  return <TabBarLinks pathname={usePathname()} navRef={ref} />;
}

/**
 * During a forward/back slide the tab bar is a view-transition participant, and browsers don't
 * hit-test those: a tap on it would land on the page behind it. Catch such taps, end the slide
 * and open the tapped tab instead.
 */
function useTapsDuringTransitions(ref: React.RefObject<HTMLElement | null>) {
  const router = useRouter();
  useEffect(() => {
    let pending: string | null = null;
    let swallowClickUntil = 0;
    const inTransition = () => {
      try {
        return document.documentElement.matches(":active-view-transition");
      } catch {
        return false;
      }
    };
    const down = (e: PointerEvent) => {
      pending = null;
      const nav = ref.current;
      if (!nav || !inTransition()) return;
      const r = nav.getBoundingClientRect();
      if (e.clientY < r.top) return;
      const row = (nav.firstElementChild as HTMLElement).getBoundingClientRect();
      const i = Math.floor(((e.clientX - row.left) / row.width) * TABS.length);
      if (i < 0 || i >= TABS.length) return;
      pending = TABS[i].href;
      e.preventDefault();
      (document as Document & { activeViewTransition?: ViewTransition | null }).activeViewTransition?.skipTransition();
    };
    const up = () => {
      if (!pending) return;
      const href = pending;
      pending = null;
      swallowClickUntil = Date.now() + 700;
      router.push(href);
    };
    const click = (e: MouseEvent) => {
      if (Date.now() > swallowClickUntil) return;
      swallowClickUntil = 0;
      e.preventDefault();
      e.stopPropagation();
    };
    const cancel = () => (pending = null);
    document.addEventListener("pointerdown", down, true);
    document.addEventListener("pointerup", up, true);
    document.addEventListener("pointercancel", cancel, true);
    document.addEventListener("click", click, true);
    return () => {
      document.removeEventListener("pointerdown", down, true);
      document.removeEventListener("pointerup", up, true);
      document.removeEventListener("pointercancel", cancel, true);
      document.removeEventListener("click", click, true);
    };
  }, [ref, router]);
}

/** Bottom navigation. Rendered without an active tab in the static shell, then hydrated. */
export function TabBarLinks({ pathname, navRef }: { pathname: string | null; navRef?: React.Ref<HTMLElement> }) {
  return (
    <nav
      ref={navRef}
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-bg/95 pb-[env(safe-area-inset-bottom)] backdrop-blur"
    >
      <div className="mx-auto grid h-14 max-w-xl grid-cols-3">
        {TABS.map((t) => {
          const active = pathname !== null && t.match(pathname);
          return (
            <Link
              key={t.href}
              href={t.href}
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
