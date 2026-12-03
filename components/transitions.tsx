import { ViewTransition, type ReactNode } from "react";

// Animation classes are defined in globals.css. Link and router.push tag navigations with a
// transition type: "nav-forward" (drill down), "nav-back" (back link, previous day) or "tab".
const BY_TYPE = { "nav-forward": "nav-forward", "nav-back": "nav-back", tab: "tab-fade", default: "none" };

/** Wraps a whole page so it slides (forward/back) or fades (tab switch) during navigation. */
export function PageTransition({ children }: { children: ReactNode }) {
  return (
    <ViewTransition enter={BY_TYPE} exit={BY_TYPE} default="none">
      <div>{children}</div>
    </ViewTransition>
  );
}

/** Content inside a Suspense boundary: fades up when it replaces its skeleton. */
export function Reveal({ children }: { children: ReactNode }) {
  return (
    <ViewTransition enter={{ ...BY_TYPE, default: "reveal" }} exit={BY_TYPE} default="none">
      <div>{children}</div>
    </ViewTransition>
  );
}
