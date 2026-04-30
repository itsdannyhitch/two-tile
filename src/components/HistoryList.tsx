"use client";
import { useEffect, useMemo, useRef } from "react";
import useSWRInfinite from "swr/infinite";
import { Skeleton } from "@/components/ui/skeleton";
import { fetcher } from "@/lib/fetcher";
import type { HistoryItem, Paginated } from "@/lib/types";

function getKey(index: number, prev: Paginated<HistoryItem> | null) {
  if (prev && !prev.next_cursor && index > 0) return null; // reached end
  if (index === 0) return "/api/history";
  if (prev?.next_cursor) return `/api/history?cursor=${prev.next_cursor}`;
  return null;
}

type Props = { query: string };

export function HistoryList({ query }: Props) {
  const { data, size, setSize, isLoading, isValidating } = useSWRInfinite<
    Paginated<HistoryItem>
  >(getKey, fetcher, {
    revalidateOnFocus: false,
    revalidateFirstPage: false,
    dedupingInterval: 60_000,
    persistSize: true,
  });

  // Flatten + filter by client-side query (debounced upstream).
  const items = useMemo(() => {
    const raw = (data ?? []).flatMap((p) => p.items);
    if (!query) return raw;
    const q = query.toLowerCase();
    return raw.filter((it) => it.question_text.toLowerCase().includes(q));
  }, [data, query]);

  const hasMore = data?.[data.length - 1]?.next_cursor != null;

  // Prefetch next page when sentinel enters the viewport. 800px rootMargin
  // means we fire before the user reaches the bottom ("ahead of scroll").
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!sentinelRef.current || !hasMore) return;
    const el = sentinelRef.current;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting && !isValidating) {
            setSize((s) => s + 1);
          }
        }
      },
      { rootMargin: "800px 0px 800px 0px", threshold: 0 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [hasMore, isValidating, setSize, size]);

  if (isLoading && !data) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <HistorySkeleton key={i} />
        ))}
      </div>
    );
  }

  if (!isLoading && items.length === 0) {
    return (
      <div className="glass rounded-3xl py-14 text-center text-sm text-zinc-400">
        No matching questions yet.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {items.map((it) => (
        <HistoryRow key={it.date} item={it} />
      ))}
      {hasMore && (
        <div ref={sentinelRef} className="h-10 w-full">
          {isValidating && <HistorySkeleton compact />}
        </div>
      )}
      {!hasMore && items.length > 0 && (
        <p className="py-7 text-center text-[12px] text-zinc-500">
          You&apos;ve reached the beginning.
        </p>
      )}
    </div>
  );
}

function HistoryRow({ item }: { item: HistoryItem }) {
  const total = item.total_yes + item.total_no;
  const yesPct = total === 0 ? 0 : Math.round((item.total_yes / total) * 100);
  return (
    <div className="group rounded-2xl border border-white/[0.06] bg-white/[0.02] p-5 transition hover:border-white/[0.12] hover:bg-white/[0.04]">
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <span className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-zinc-500">
            {item.date}
          </span>
          {item.my_answer != null && (
            <span
              className={
                "rounded-full border px-2.5 py-0.5 text-[10.5px] font-medium tracking-wide " +
                (item.my_answer
                  ? "border-emerald-400/25 bg-emerald-500/10 text-emerald-300"
                  : "border-rose-400/25 bg-rose-500/10 text-rose-300")
              }
            >
              you · {item.my_answer ? "Yes" : "No"}
            </span>
          )}
        </div>
        <p className="text-balance text-[15px] leading-snug text-zinc-100">
          {item.question_text}
        </p>
        {total > 0 && (
          <div className="flex items-center gap-3 text-[12px] text-zinc-400">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-rose-500/15">
              <div
                className="h-full bg-gradient-to-r from-emerald-400/80 to-emerald-500/80"
                style={{ width: `${yesPct}%` }}
                aria-hidden
              />
            </div>
            <span className="tabular text-zinc-500">
              {yesPct}% Yes · {total.toLocaleString()} answers
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

function HistorySkeleton({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={
        "rounded-2xl border border-white/[0.05] bg-white/[0.015] " +
        (compact ? "p-3" : "p-5")
      }
    >
      <div className="space-y-3">
        <Skeleton className="h-3 w-20 bg-white/[0.04]" />
        <Skeleton className="h-5 w-3/4 bg-white/[0.04]" />
        <Skeleton className="h-1.5 w-full bg-white/[0.04]" />
      </div>
    </div>
  );
}
