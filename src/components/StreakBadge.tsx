"use client";
import useSWR from "swr";
import { fetcher } from "@/lib/fetcher";
import { Badge } from "@/components/ui/badge";
import type { Profile } from "@/lib/types";

export function StreakBadge() {
  const { data } = useSWR<{ profile: Profile | null }>("/api/streak", fetcher, {
    revalidateOnFocus: false,
    dedupingInterval: 30_000,
  });
  const streak = data?.profile?.current_streak ?? 0;
  if (streak <= 0) return null;
  return (
    <Badge variant="secondary" className="bg-amber-500/15 text-amber-300 border border-amber-500/30">
      🔥 {streak}-day streak
    </Badge>
  );
}
