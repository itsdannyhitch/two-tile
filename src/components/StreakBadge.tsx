"use client";
import useSWR from "swr";
import { fetcher } from "@/lib/fetcher";
import type { Profile } from "@/lib/types";

export function StreakBadge() {
  const { data } = useSWR<{ profile: Profile | null }>("/api/streak", fetcher, {
    revalidateOnFocus: false,
    dedupingInterval: 30_000,
  });
  const streak = data?.profile?.current_streak ?? 0;
  if (streak <= 0) return null;
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-500/10 px-3 py-1 text-[12px] font-medium text-amber-200">
      <span aria-hidden>✦</span>
      <span className="tabular">{streak}</span>
      <span className="text-amber-200/70">day streak</span>
    </span>
  );
}
