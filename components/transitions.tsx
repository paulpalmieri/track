import { ViewTransition, type ReactNode } from "react";

// Animation classes are defined in globals.css. Link and router.push tag navigations with a
// transition type: "nav-forward" (drill down) or "nav-back" (back link, previous day).
// Tab switches are not animated as view transitions: during one, the anchored tab bar can't
// receive taps, so quick tab switching would swallow taps. Their content just fades in (CSS).
const BY_TYPE = { "nav-forward": "nav-forward", "nav-back": "nav-back", default: "none" };

/** Wraps a whole page so it slides (forward/back) or fades (tab switch) during navigation. */
export function PageTransition({ children }: { children: ReactNode }) {
  return (
    <ViewTransition enter={BY_TYPE} exit={BY_TYPE} default="none">
      <div>{children}</div>
    </ViewTransition>
  );
}
