"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

/**
 * Tabs are prefetched so switching is instant. If what's shown was rendered a while ago
 * (prefetched, or kept from an earlier visit), refresh it once in the background.
 */
export function RefreshIfStale({ renderedAt, maxAgeMs = 30_000 }: { renderedAt: number; maxAgeMs?: number }) {
  const router = useRouter();
  const [initial] = useState(renderedAt); // checked once per mount, so clock skew can't loop
  useEffect(() => {
    if (Date.now() - initial > maxAgeMs) router.refresh();
  }, [initial, maxAgeMs, router]);
  return null;
}

/** Thin bar at the top while a navigation takes longer than a moment. */
export function NavProgress() {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const [pending, setPending] = useState<string | null>(null);
  const [visible, setVisible] = useState(false);
  const current = `${pathname}?${search}`;

  // Navigation finished: the URL changed. (State derived from the previous render.)
  const [seen, setSeen] = useState(current);
  if (seen !== current) {
    setSeen(current);
    setPending(null);
    setVisible(false);
  }

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const a = (e.target as Element).closest?.("a");
      if (!a || a.target || a.origin !== location.origin) return;
      if (a.pathname + a.search === location.pathname + location.search) return;
      setPending(a.href);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  useEffect(() => {
    if (!pending) return;
    const show = setTimeout(() => setVisible(true), 150);
    const giveUp = setTimeout(() => setPending(null), 10_000);
    return () => {
      clearTimeout(show);
      clearTimeout(giveUp);
    };
  }, [pending]);

  if (!pending || !visible) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-50 h-0.5 overflow-hidden pt-[env(safe-area-inset-top)]" aria-hidden="true">
      <div className="animate-progress h-0.5 bg-accent" />
    </div>
  );
}
