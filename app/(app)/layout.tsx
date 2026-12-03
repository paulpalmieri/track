import { Suspense } from "react";
import { NavProgress } from "@/components/freshness";
import { ResumeRefresh } from "@/components/resume-refresh";
import { TabBar, TabBarLinks } from "@/components/tab-bar";
import { ToastProvider } from "@/components/toast";

// Pages wait for their data instead of showing loading skeletons: queries are fast for a
// single user, and a finished page sliding in feels better than placeholders popping.
export const instant = false;

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <ToastProvider>
      <ResumeRefresh />
      <Suspense fallback={null}>
        <NavProgress />
      </Suspense>
      <div className="mx-auto min-h-dvh max-w-xl pb-[calc(3.5rem+env(safe-area-inset-bottom))]">{children}</div>
      <Suspense fallback={<TabBarLinks pathname={null} />}>
        <TabBar />
      </Suspense>
    </ToastProvider>
  );
}
