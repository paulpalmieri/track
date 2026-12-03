"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { Icon } from "./icons";

/** Bottom sheet on phones, centered dialog on wider screens. Built on <dialog>. */
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose(); // tap on the backdrop
      }}
      className="mx-auto mt-auto mb-0 w-full max-w-xl rounded-t-xl border border-b-0 border-border bg-bg p-0 text-fg backdrop:bg-black/40 sm:mb-auto sm:max-w-md sm:rounded-xl sm:border-b"
    >
      <div className="pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="flex items-center justify-between border-b border-border py-2 pr-2 pl-4">
          <h2 className="text-base font-semibold">{title}</h2>
          <button type="button" onClick={onClose} className="btn btn-invisible size-9 px-0" aria-label="Close">
            <Icon name="x" />
          </button>
        </div>
        {open && <div className="px-4 pt-4">{children}</div>}
      </div>
    </dialog>
  );
}
