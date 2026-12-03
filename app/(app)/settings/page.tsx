import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { logout } from "@/app/actions";
import { Icon } from "@/components/icons";
import { LimitRow, TrackerToggle } from "@/components/settings-controls";
import { Page, Section, TopBar } from "@/components/top-bar";
import { Skeleton } from "@/components/ui";
import { TIME_ZONE } from "@/lib/dates";
import { getLimits, getTodayTrackers } from "@/lib/queries";
import { COUNTER_KINDS, COUNTERS, TRACKER_IDS } from "@/lib/trackers";
import { PageTransition, Reveal } from "@/components/transitions";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <PageTransition>
      <>
        <TopBar title="Settings" />
        <Page>
          <Suspense fallback={<Skeleton className="h-[520px]" />}>
            <Reveal>
            <SettingsContent />
          </Reveal>
          </Suspense>

          <Section title="Data">
            <ul className="box divide-y divide-border">
              <li>
                <Link transitionTypes={["nav-forward"]} href="/workouts" className="flex items-center justify-between px-4 py-3 text-sm active:bg-bg-inset">
                  All workouts <Icon name="chevronRight" className="text-fg-muted" />
                </Link>
              </li>
              <li>
                <Link transitionTypes={["nav-forward"]} href="/exercises" className="flex items-center justify-between px-4 py-3 text-sm active:bg-bg-inset">
                  Exercises <Icon name="chevronRight" className="text-fg-muted" />
                </Link>
              </li>
              <li className="flex items-center justify-between px-4 py-3 text-sm">
                Time zone <span className="text-fg-muted">{TIME_ZONE}</span>
              </li>
            </ul>
          </Section>

          <form action={logout}>
            <button type="submit" className="btn btn-danger h-11 w-full">
              <Icon name="signOut" /> Sign out
            </button>
          </form>
        </Page>
      </>
    </PageTransition>
  );
}

async function SettingsContent() {
  const [shown, limits] = await Promise.all([getTodayTrackers(), getLimits()]);
  return (
    <>
      <Section title="On Today">
        <div className="box divide-y divide-border">
          {TRACKER_IDS.map((id) => (
            <TrackerToggle key={id} id={id} on={shown.includes(id)} />
          ))}
        </div>
      </Section>
      <Section title="Limits">
        <div className="box divide-y divide-border">
          {COUNTER_KINDS.map((k) => (
            <LimitRow key={k} kind={k} period={limits[k]?.period ?? COUNTERS[k].period} max={limits[k]?.max} />
          ))}
        </div>
        <p className="mt-2 px-1 text-xs text-fg-muted">Optional. Leave empty for no limit.</p>
      </Section>
    </>
  );
}
