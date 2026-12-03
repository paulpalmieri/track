// Minimal 16px stroke icon set.
const PATHS = {
  graph: "M2 2v12h12 M5 10l3-3 2 2 4-4",
  history: "M2.5 8a5.5 5.5 0 1 0 1.6-3.9 M2 2.5v2.5h2.5 M8 5v3l2 1.5",
  list: "M6 4h8 M6 8h8 M6 12h8 M2.5 4h.01 M2.5 8h.01 M2.5 12h.01",
  pulse: "M1.5 8h3l1.5-4 3 8 1.5-4h4",
  plus: "M8 3v10 M3 8h10",
  trash: "M3 4.5h10 M6.5 4.5V3h3v1.5 M4.5 4.5l.5 9h6l.5-9",
  pencil: "M10.5 2.5l3 3L6 13H3v-3z",
  x: "M4 4l8 8 M12 4l-8 8",
  check: "M3 8.5l3 3 7-7",
  signOut: "M6 2.5H3v11h3 M10 5l3 3-3 3 M13 8H6",
  trophy: "M5 2.5h6v4a3 3 0 0 1-6 0z M5 4H2.5v1A2.5 2.5 0 0 0 5 7.5 M11 4h2.5v1A2.5 2.5 0 0 1 11 7.5 M8 9.5v2.5 M5.5 13.5h5",
  clock: "M8 2a6 6 0 1 0 0 12A6 6 0 0 0 8 2z M8 5v3l2 1.5",
  repeat: "M2.5 7V6a2.5 2.5 0 0 1 2.5-2.5h8 M11 1.5l2 2-2 2 M13.5 9v1a2.5 2.5 0 0 1-2.5 2.5H3 M5 14.5l-2-2 2-2",
  archive: "M2 3h12v3H2z M3 6v7h10V6 M6.5 9h3",
  chevronRight: "M6 3.5l4.5 4.5L6 12.5",
  calendar: "M2.5 3.5h11v10h-11z M2.5 6.5h11 M5.5 2v3 M10.5 2v3",
  cigarette: "M1.5 9.5h12v3h-12z M10 9.5v3 M12.5 7.5c0-1.2-1-1.3-1-2.5s1-1.3 1-2.5 M14.5 7.5c0-1.2-1-1.3-1-2.5",
  pint: "M4 2.5h8l-1 11H5z M4.3 5.5h7.4",
  coffee: "M2.5 6.5h8.5v3.5a3 3 0 0 1-3 3h-2.5a3 3 0 0 1-3-3z M11 7.5h1a1.75 1.75 0 0 1 0 3.5h-1 M5.5 2.5v2 M8 2.5v2",
  smile: "M8 2a6 6 0 1 0 0 12A6 6 0 0 0 8 2z M5.5 9.5s1 1.5 2.5 1.5 2.5-1.5 2.5-1.5 M6 6.5h.01 M10 6.5h.01",
  dumbbell: "M1.5 6.5v3 M3.5 4.5v7 M12.5 4.5v7 M14.5 6.5v3 M3.5 8h9",
  scale: "M3 2.5h10a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1z M5.5 6.5a2.5 2.5 0 0 1 5 0 M8 6.5l1.2-1.6",
  chevronLeft: "M10 3.5L5.5 8l4.5 4.5",
  sliders: "M2 4.5h7 M12 4.5h2 M2 11.5h2 M7 11.5h7 M10.5 3v3 M5.5 10v3",
  today: "M2.5 3.5h11v10h-11z M2.5 6.5h11 M5.5 2v3 M10.5 2v3 M6.5 10h3",
  ruler: "M2 10.5l8.5-8.5 3.5 3.5L5.5 14z M5 7.5l1.5 1.5 M7 5.5l1.5 1.5 M9 3.5l1.5 1.5",
} as const;

export type IconName = keyof typeof PATHS;

/** 16px by default; pass a `size-*` class to change it. */
export function Icon({ name, className = "" }: { name: IconName; className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${/(^|\s)size-/.test(className) ? "" : "size-4 "}${className}`}
      aria-hidden="true"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
