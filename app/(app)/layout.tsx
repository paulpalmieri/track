import Link from "next/link";
import { Suspense } from "react";
import { logout } from "../actions";
import { Icon } from "@/components/icons";
import { Logo } from "@/components/logo";
import { Nav, NavLinks } from "@/components/nav";
import { TimeZoneSync } from "@/components/timezone-sync";
import { QuickLogButton } from "@/components/quick-log";
import { ToastProvider } from "@/components/toast";
import { getCounterSummaries } from "@/lib/habits";
import { getToday } from "@/lib/request";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <ToastProvider>
      <TimeZoneSync />
      <header className="border-b border-border bg-bg-subtle">
        <div className="mx-auto max-w-5xl px-4">
          <div className="flex h-14 items-center gap-3">
            <Link href="/" className="flex items-center gap-2 font-semibold">
              <Logo className="size-7" />
              <span>track</span>
            </Link>
            <div className="ml-auto flex items-center gap-2">
              <Suspense fallback={<CigaretteFallback />}>
                <HeaderCigarette />
              </Suspense>
              <Link href="/log" className="btn btn-primary" aria-label="Log workout">
                <Icon name="plus" />
                <span className="hidden min-[400px]:inline">Log workout</span>
              </Link>
              <form action={logout}>
                <button type="submit" className="btn btn-invisible px-2" title="Sign out" aria-label="Sign out">
                  <Icon name="signOut" />
                </button>
              </form>
            </div>
          </div>
          <Suspense fallback={<NavLinks pathname={null} />}>
            <Nav />
          </Suspense>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-6 pb-16">{children}</main>
    </ToastProvider>
  );
}

async function HeaderCigarette() {
  const s = (await getCounterSummaries(await getToday())).cigarette;
  return <QuickLogButton kind="cigarette" count={s.current} period={s.period} />;
}

function CigaretteFallback() {
  return (
    <span className="btn gap-0 overflow-hidden p-0 opacity-60" aria-hidden="true">
      <span className="flex h-full items-center gap-1.5 px-2.5">
        <Icon name="cigarette" />
        <span className="hidden sm:inline">Cigarette</span>
      </span>
      <span className="flex h-full items-center border-l border-border bg-bg px-2.5">–</span>
    </span>
  );
}
