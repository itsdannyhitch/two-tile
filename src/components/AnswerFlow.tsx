"use client";
import { useEffect, useState, useTransition } from "react";
import dynamic from "next/dynamic";
import useSWR, { mutate as globalMutate } from "swr";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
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

  // Live globe stats — poll every 8s once the user has answered.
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

  // Stranger — fetched after the lock.
  const { data: strangerData } = useSWR<{ stranger: Stranger | null }>(
    answer ? "/api/stranger" : null,
    fetcher,
    { revalidateOnFocus: false, dedupingInterval: 60_000 },
  );
  const stranger = strangerData?.stranger ?? null;

  // Prefetch history once locked-in — likely next destination.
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
      void globalMutate("/api/streak");
      void globalMutate("/api/stats");
      startTransition(() => {});
      if (data.answer.reason) {
        toast.success("Locked in. The world is waking up around you.");
      } else {
        toast.success("Locked in.");
      }
    } catch (e) {
      void mutate({ answer: null }, { revalidate: false });
      toast.error(e instanceof Error ? e.message : "Could not save answer");
    } finally {
      setSubmitting(null);
    }
  }

  if (!answer) {
    return (
      <div className="space-y-8">
        <div className="space-y-4 text-center">
          <p className="eyebrow text-zinc-500">Today · everyone on Earth</p>
          <h1 className="display text-balance text-[2rem] font-semibold leading-[1.04] text-zinc-50 sm:text-[2.75rem] md:text-[3.25rem]">
            {initialQuestion.question.text}
          </h1>
        </div>

        <div className="glass space-y-5 rounded-3xl p-6 sm:p-8">
          <Textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="One sentence on why (optional, max 280 chars). A stranger from somewhere will read this."
            maxLength={280}
            rows={3}
            className="resize-none rounded-2xl border-white/10 bg-black/30 text-[15px] leading-relaxed text-zinc-100 placeholder:text-zinc-500"
            aria-label="Optional reason"
          />
          <div className="grid grid-cols-2 gap-3">
            <Button
              size="lg"
              disabled={!!submitting}
              onClick={() => submit(true)}
              className="group relative h-14 overflow-hidden rounded-2xl bg-gradient-to-b from-emerald-400 to-emerald-500 text-base font-semibold text-emerald-950 shadow-[0_1px_0_rgba(255,255,255,0.4)_inset,0_8px_24px_-6px_rgba(16,185,129,0.4)] transition hover:from-emerald-300 hover:to-emerald-400 disabled:opacity-60"
            >
              {submitting === "yes" ? "Locking…" : "Yes"}
            </Button>
            <Button
              size="lg"
              disabled={!!submitting}
              onClick={() => submit(false)}
              variant="destructive"
              className="group relative h-14 overflow-hidden rounded-2xl bg-gradient-to-b from-rose-400 to-rose-500 text-base font-semibold text-rose-50 shadow-[0_1px_0_rgba(255,255,255,0.3)_inset,0_8px_24px_-6px_rgba(244,63,94,0.4)] transition hover:from-rose-300 hover:to-rose-400 disabled:opacity-60"
            >
              {submitting === "no" ? "Locking…" : "No"}
            </Button>
          </div>
          <p className="text-center text-[13px] text-zinc-500">
            Your answer is locked permanently. You can&apos;t see anyone else&apos;s
            until you&apos;ve answered.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-7">
      <div className="space-y-3 text-center">
        <p className="eyebrow text-zinc-500">Today · {initialQuestion.date}</p>
        <h1 className="display text-balance text-2xl font-semibold leading-tight text-zinc-100 sm:text-3xl">
          {initialQuestion.question.text}
        </h1>
        <p className="text-sm text-zinc-400">
          You answered{" "}
          <span
            className={
              answer.answer
                ? "font-semibold text-emerald-400"
                : "font-semibold text-rose-400"
            }
          >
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

      <StrangerCard
        stranger={stranger}
        loading={!strangerData}
        myAnswer={answer.answer}
      />

      {pending && <Skeleton className="mx-auto h-2 w-24" />}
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
    <div className="glass space-y-3 rounded-3xl p-7 sm:p-8">
      <p className="eyebrow text-zinc-500">
        One stranger said {myAnswer ? "No" : "Yes"}
      </p>
      {loading ? (
        <>
          <Skeleton className="h-6 w-3/4 bg-white/5" />
          <Skeleton className="h-6 w-2/3 bg-white/5" />
        </>
      ) : stranger ? (
        <>
          <p className="text-pretty text-xl leading-snug text-zinc-100">
            &ldquo;{stranger.reason}&rdquo;
          </p>
          <p className="text-[13px] text-zinc-500">
            — anonymous · {countryName(stranger.country_code)}
          </p>
        </>
      ) : (
        <p className="text-sm leading-relaxed text-zinc-400">
          No one has written a sentence on the other side yet. Check back as the
          globe lights up.
        </p>
      )}
    </div>
  );
}
