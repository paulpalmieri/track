"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** A home-screen app resumes where it was left: refresh the data when it comes back after a while. */
export function ResumeRefresh() {
  const router = useRouter();
  useEffect(() => {
    let hiddenAt = 0;
    const onChange = () => {
      if (document.visibilityState === "hidden") hiddenAt = Date.now();
      else if (hiddenAt && Date.now() - hiddenAt > 60_000) router.refresh();
    };
    document.addEventListener("visibilitychange", onChange);
    return () => document.removeEventListener("visibilitychange", onChange);
  }, [router]);
  return null;
}
