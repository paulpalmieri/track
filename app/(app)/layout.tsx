import { Suspense } from "react";
import { ResumeRefresh } from "@/components/resume-refresh";
import { TabBar, TabBarLinks } from "@/components/tab-bar";
import { ToastProvider } from "@/components/toast";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <ToastProvider>
      <ResumeRefresh />
      <div className="mx-auto min-h-dvh max-w-xl pb-[calc(3.5rem+env(safe-area-inset-bottom))]">{children}</div>
      <Suspense fallback={<TabBarLinks pathname={null} />}>
        <TabBar />
      </Suspense>
    </ToastProvider>
  );
}
