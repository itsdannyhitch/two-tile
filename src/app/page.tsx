import { Suspense } from "react";
import { headers } from "next/headers";
import { AnswerFlow } from "@/components/AnswerFlow";
import { CountdownToMidnight } from "@/components/CountdownToMidnight";
import { StreakBadge } from "@/components/StreakBadge";
import { Skeleton } from "@/components/ui/skeleton";
import { getDailyQuestion, getGlobeStats } from "@/lib/daily";
import { todayUtc } from "@/lib/date";
import { getSupabaseRouteClient } from "@/lib/supabase/server";
import type { Answer } from "@/lib/types";

export const dynamic = "force-dynamic";
export const revalidate = 0;

async function getInitialAnswer(date: string): Promise<Answer | null> {
  const supabase = await getSupabaseRouteClient();
  if (!supabase) return null;
  const { data: userRes } = await supabase.auth.getUser();
  if (!userRes.user) return null;
  const { data } = await supabase
    .from("answers")
    .select("id, date, question_id, answer, reason, country_code, created_at")
    .eq("date", date)
    .eq("user_id", userRes.user.id)
    .maybeSingle();
  return (data as Answer | null) ?? null;
}

export default async function HomePage() {
  // Touch headers so the page always renders dynamically (per-user state).
  await headers();
  const date = todayUtc();

  // Critical data prefetch — these run in parallel on the server. The globe
  // stats are tiny and cached so this doesn't block paint.
  const [dq, stats, initialAnswer] = await Promise.all([
    getDailyQuestion(date),
    getGlobeStats(date),
    getInitialAnswer(date),
  ]);

  return (
    <main className="mx-auto w-full max-w-3xl px-4 pb-16 pt-8 sm:pt-12">
      <div className="mb-6 flex items-center justify-between gap-3">
        <CountdownToMidnight />
        <Suspense fallback={<Skeleton className="h-5 w-24" />}>
          <StreakBadge />
        </Suspense>
      </div>
      <AnswerFlow
        initialQuestion={dq}
        initialStats={stats}
        initialAnswer={initialAnswer}
      />
    </main>
  );
}
