export function Logo({ className = "size-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="7" fill="var(--success)" />
      <g fill="#fff">
        <rect x="6" y="6" width="5" height="5" rx="1" opacity=".45" />
        <rect x="13.5" y="6" width="5" height="5" rx="1" />
        <rect x="21" y="6" width="5" height="5" rx="1" opacity=".7" />
        <rect x="6" y="13.5" width="5" height="5" rx="1" />
        <rect x="13.5" y="13.5" width="5" height="5" rx="1" opacity=".7" />
        <rect x="21" y="13.5" width="5" height="5" rx="1" />
        <rect x="6" y="21" width="5" height="5" rx="1" opacity=".7" />
        <rect x="13.5" y="21" width="5" height="5" rx="1" />
        <rect x="21" y="21" width="5" height="5" rx="1" opacity=".45" />
      </g>
    </svg>
  );
}
