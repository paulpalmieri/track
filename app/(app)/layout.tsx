import Link from "next/link";
import { Suspense } from "react";
import { logout } from "../actions";
import { Icon } from "@/components/icons";
import { Logo } from "@/components/logo";
import { Nav, NavLinks } from "@/components/nav";
import { TimeZoneSync } from "@/components/timezone-sync";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <TimeZoneSync />
      <header className="border-b border-border bg-bg-subtle">
        <div className="mx-auto max-w-5xl px-4">
          <div className="flex h-14 items-center gap-3">
            <Link href="/" className="flex items-center gap-2 font-semibold">
              <Logo className="size-7" />
              <span>track</span>
            </Link>
            <div className="ml-auto flex items-center gap-2">
              <Link href="/log" className="btn btn-primary">
                <Icon name="plus" />
                Log workout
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
    </>
  );
}
