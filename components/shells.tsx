import { isTrackerId, TRACKERS } from "@/lib/trackers";
import { Icon } from "./icons";
import { TopBar } from "./top-bar";

// Instant loading states for the tabs: the destination's own header, no placeholder boxes.
// The content fades in when it arrives (see `.animate-content`).

export function TodayShell() {
  return (
    <header className="sticky top-0 z-20 border-b border-border bg-bg/95 pt-[env(safe-area-inset-top)] backdrop-blur">
      <div className="flex h-14 items-center gap-1 px-2">
        <span className="flex size-11 items-center justify-center text-fg-muted">
          <Icon name="chevronLeft" className="size-5" />
        </span>
        <span className="flex flex-1 flex-col items-center leading-tight">
          <span className="text-base font-semibold">Today</span>
          <span className="text-xs text-transparent">·</span>
        </span>
        <span className="size-11" />
      </div>
    </header>
  );
}

export function TabShell({ title }: { title: string }) {
  return <TopBar title={title} />;
}

/** Stats detail pages: same title and back link as the page itself, shown while its data loads. */
export function StatsDetailShell({ id }: { id: string }) {
  const title = id === "workout" ? "Workouts" : isTrackerId(id) ? TRACKERS[id].label : "Stats";
  return <TopBar title={title} back={{ href: "/stats", label: "Stats" }} />;
}
