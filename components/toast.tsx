"use client";

import { createContext, use, useCallback, useEffect, useRef, useState, type ReactNode } from "react";

type Toast = { id: number; message: ReactNode; action?: { label: string; onClick: () => void } };
const ToastContext = createContext<((t: Omit<Toast, "id">) => void) | null>(null);

/** Single bottom toast (newest replaces older), auto-dismissed after 6s. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const seq = useRef(0);

  const show = useCallback((t: Omit<Toast, "id">) => {
    clearTimeout(timer.current);
    setToast({ ...t, id: ++seq.current });
    timer.current = setTimeout(() => setToast(null), 6000);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <ToastContext value={show}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex justify-center px-4 pb-[env(safe-area-inset-bottom)]">
        {toast && (
          <div
            key={toast.id}
            className="pointer-events-auto flex items-center gap-3 rounded-md bg-[#25292e] py-2 pr-2 pl-4 text-sm text-white shadow-xl"
          >
            <span>{toast.message}</span>
            {toast.action && (
              <button
                type="button"
                className="rounded-md px-2 py-1 font-semibold text-[#4493f8] hover:bg-white/10"
                onClick={() => {
                  toast.action!.onClick();
                  setToast(null);
                }}
              >
                {toast.action.label}
              </button>
            )}
          </div>
        )}
      </div>
    </ToastContext>
  );
}

export function useToast() {
  const show = use(ToastContext);
  if (!show) throw new Error("useToast must be used inside <ToastProvider>");
  return show;
}
