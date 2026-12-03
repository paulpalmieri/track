import Link from "next/link";

/** Link-based segmented control (state lives in the URL). */
export function Segmented({ items, value }: { items: { value: string; label: string; href: string }[]; value: string }) {
  return (
    <div className="inline-flex rounded-md border border-border bg-bg-subtle p-0.5 text-xs" role="tablist">
      {items.map((item) => (
        <Link
          key={item.value}
          href={item.href}
          scroll={false}
          role="tab"
          aria-selected={item.value === value}
          className={`rounded-[5px] px-2.5 py-1 font-medium ${
            item.value === value ? "bg-bg text-fg shadow-[0_0_0_1px_var(--border)]" : "text-fg-muted hover:text-fg"
          }`}
        >
          {item.label}
        </Link>
      ))}
    </div>
  );
}
