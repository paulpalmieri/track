"use client";

import { useParams } from "next/navigation";
import { StatsDetailShell } from "@/components/shells";

export default function Loading() {
  const { id } = useParams<{ id: string }>();
  return <StatsDetailShell id={id} />;
}
