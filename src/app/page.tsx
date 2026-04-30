import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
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

export default async function HomePage() {
  // Touch headers so the page always renders dynamically (per-user state).
  await headers();
  const date = todayUtc();

  const supabase = await getSupabaseRouteClient();
  if (!supabase) {
    return (
      <main className="mx-auto w-full max-w-3xl px-4 pb-16 pt-12">
        <p className="text-sm text-zinc-400">Backend not configured.</p>
      </main>
    );
  }

  const { data: userRes } = await supabase.auth.getUser();
  if (!userRes.user) {
    redirect("/signin");
  }

  // Critical data prefetch — these run in parallel on the server.
  const [dq, stats, initialAnswer] = await Promise.all([
    getDailyQuestion(date),
    getGlobeStats(date),
    getInitialAnswer(supabase, date, userRes.user.id),
  ]);

  return (
    <main className="mx-auto w-full max-w-3xl px-4 pb-20 pt-10 sm:pt-14">
      <div className="mb-7 flex items-center justify-between gap-3">
        <CountdownToMidnight />
        <Suspense fallback={<Skeleton className="h-6 w-24 rounded-full" />}>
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

async function getInitialAnswer(
  supabase: NonNullable<Awaited<ReturnType<typeof getSupabaseRouteClient>>>,
  date: string,
  userId: string,
): Promise<Answer | null> {
  const { data } = await supabase
    .from("answers")
    .select("id, date, question_id, answer, reason, country_code, created_at")
    .eq("date", date)
    .eq("user_id", userId)
    .maybeSingle();
  return (data as Answer | null) ?? null;
}
