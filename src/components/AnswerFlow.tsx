"use client";
import { useEffect, useState, useTransition } from "react";
import dynamic from "next/dynamic";
import useSWR, { mutate as globalMutate } from "swr";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { fetcher } from "@/lib/fetcher";
import { countryName } from "@/lib/countries";
import type { Answer, DailyQuestion, GlobeStats, Stranger } from "@/lib/types";
import { GlobeSkeleton } from "./GlobeSkeleton";

// Heavy 3D bundle — load only when the user is past the answer step.
const GlobeViz = dynamic(() => import("./GlobeViz"), {
  ssr: false,
  loading: () => <GlobeSkeleton />,
});

type Props = {
  initialQuestion: DailyQuestion;
  initialStats: GlobeStats;
  initialAnswer: Answer | null;
};

export function AnswerFlow({ initialQuestion, initialStats, initialAnswer }: Props) {
  const [reason, setReason] = useState("");
  const [pending, startTransition] = useTransition();
  const [submitting, setSubmitting] = useState<null | "yes" | "no">(null);

  // Persisted answer state (server-truthful).
  const { data: answerData, mutate } = useSWR<{ answer: Answer | null }>(
    "/api/answer",
    fetcher,
    {
      fallbackData: { answer: initialAnswer },
      revalidateOnFocus: false,
      dedupingInterval: 30_000,
    },
  );
  const answer = answerData?.answer ?? null;

  // Live globe stats: poll every 8s but only after the user answers (they don't
  // need to see the globe before that).
  const { data: statsData } = useSWR<GlobeStats>(
    answer ? "/api/stats" : null,
    fetcher,
    {
      fallbackData: initialStats,
      refreshInterval: answer ? 8_000 : 0,
      dedupingInterval: 5_000,
      revalidateOnFocus: false,
    },
  );
  const stats = statsData ?? initialStats;

  // Stranger sentence — only fetched after the lock.
  const { data: strangerData } = useSWR<{ stranger: Stranger | null }>(
    answer ? "/api/stranger" : null,
    fetcher,
    { revalidateOnFocus: false, dedupingInterval: 60_000 },
  );
  const stranger = strangerData?.stranger ?? null;

  // Prefetch the history page once the user is locked in — they're likely
  // to navigate there next.
  useEffect(() => {
    if (!answer) return;
    void fetch("/api/history", { credentials: "same-origin" }).catch(() => {});
  }, [answer]);

  async function submit(choice: boolean) {
    if (answer || submitting) return;
    setSubmitting(choice ? "yes" : "no");

    const optimistic: Answer = {
      id: "optimistic",
      date: initialQuestion.date,
      question_id: initialQuestion.question.id,
      answer: choice,
      reason: reason.trim() || null,
      country_code: null,
      created_at: new Date().toISOString(),
    };
    // Optimistic UI flip — feel instantaneous.
    void mutate({ answer: optimistic }, { revalidate: false });

    try {
      const res = await fetch("/api/answer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answer: choice, reason: reason.trim() }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Could not save answer");
      }
      const data = (await res.json()) as { answer: Answer };
      void mutate({ answer: data.answer }, { revalidate: false });
      // Refresh streak + stats.
      void globalMutate("/api/streak");
      void globalMutate("/api/stats");
      startTransition(() => {
        // Allow the globe to mount.
      });
      if (data.answer.reason) {
        toast.success("Locked in. The world is waking up around you.");
      } else {
        toast.success("Locked in.");
      }
    } catch (e) {
      // Rollback
      void mutate({ answer: null }, { revalidate: false });
      toast.error(e instanceof Error ? e.message : "Could not save answer");
    } finally {
      setSubmitting(null);
    }
  }

  if (!answer) {
    return (
      <div className="space-y-6">
        <Card className="border-white/10 bg-zinc-950/70 shadow-[0_0_60px_-20px_rgba(120,140,255,0.35)]">
          <CardContent className="space-y-6 p-6 sm:p-10">
            <div className="space-y-3 text-center">
              <p className="text-xs uppercase tracking-[0.2em] text-zinc-500">
                Today · everyone on Earth
              </p>
              <h1 className="text-balance text-2xl font-semibold leading-tight text-zinc-50 sm:text-3xl md:text-4xl">
                {initialQuestion.question.text}
              </h1>
            </div>
            <Textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="One sentence on why (optional, max 280 chars). A stranger from somewhere will read this."
              maxLength={280}
              rows={3}
              className="resize-none border-white/10 bg-black/40 text-zinc-100 placeholder:text-zinc-500"
              aria-label="Optional reason"
            />
            <div className="grid grid-cols-2 gap-3">
              <Button
                size="lg"
                disabled={!!submitting}
                onClick={() => submit(true)}
                className="h-14 bg-emerald-500/90 text-base font-semibold text-emerald-950 hover:bg-emerald-400 disabled:opacity-60"
              >
                {submitting === "yes" ? "Locking…" : "Yes"}
              </Button>
              <Button
                size="lg"
                disabled={!!submitting}
                onClick={() => submit(false)}
                variant="destructive"
                className="h-14 bg-rose-500/90 text-base font-semibold text-rose-50 hover:bg-rose-500 disabled:opacity-60"
              >
                {submitting === "no" ? "Locking…" : "No"}
              </Button>
            </div>
            <p className="text-center text-xs text-zinc-500">
              Your answer is locked permanently. You can&apos;t see anyone else&apos;s
              until you&apos;ve answered.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-3 text-center">
        <p className="text-xs uppercase tracking-[0.2em] text-zinc-500">
          Today · {initialQuestion.date}
        </p>
        <h1 className="text-balance text-xl font-semibold leading-tight text-zinc-100 sm:text-2xl">
          {initialQuestion.question.text}
        </h1>
        <p className="text-sm text-zinc-400">
          You answered{" "}
          <span className={answer.answer ? "text-emerald-400" : "text-rose-400"}>
            {answer.answer ? "Yes" : "No"}
          </span>
          . Locked.
        </p>
      </div>

      <GlobeViz
        stats={stats}
        myAnswer={answer.answer}
        myCountry={answer.country_code}
      />

      <StrangerCard stranger={stranger} loading={!strangerData} myAnswer={answer.answer} />

      {pending && <Skeleton className="h-2 w-24" />}
    </div>
  );
}

function StrangerCard({
  stranger,
  loading,
  myAnswer,
}: {
  stranger: Stranger | null;
  loading: boolean;
  myAnswer: boolean;
}) {
  return (
    <Card className="border-white/10 bg-zinc-950/70">
      <CardContent className="space-y-3 p-6 sm:p-8">
        <p className="text-xs uppercase tracking-[0.2em] text-zinc-500">
          One stranger said {myAnswer ? "No" : "Yes"}
        </p>
        {loading ? (
          <>
            <Skeleton className="h-5 w-3/4" />
            <Skeleton className="h-5 w-2/3" />
          </>
        ) : stranger ? (
          <>
            <p className="text-pretty text-lg leading-snug text-zinc-100">
              &ldquo;{stranger.reason}&rdquo;
            </p>
            <p className="text-xs text-zinc-400">
              — anonymous · {countryName(stranger.country_code)}
            </p>
          </>
        ) : (
          <p className="text-sm text-zinc-400">
            No one has written a sentence on the other side yet. Check back as the
            globe lights up.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
