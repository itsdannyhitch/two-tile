"use client";
import { useEffect, useMemo, useRef } from "react";
import useSWRInfinite from "swr/infinite";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { fetcher } from "@/lib/fetcher";
import type { HistoryItem, Paginated } from "@/lib/types";

function getKey(index: number, prev: Paginated<HistoryItem> | null) {
  if (prev && !prev.next_cursor && index > 0) return null; // reached end
  if (index === 0) return "/api/history";
  if (prev?.next_cursor) return `/api/history?cursor=${prev.next_cursor}`;
  return null;
}

type Props = {
  query: string;
};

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

  // Prefetch next page when the sentinel near the bottom enters the
  // viewport. rootMargin is set generously so we fire BEFORE the user
  // actually reaches it ("ahead of scroll" prefetch).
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
      <Card className="border-white/10 bg-zinc-950/70">
        <CardContent className="py-10 text-center text-sm text-zinc-400">
          No matching questions yet.
        </CardContent>
      </Card>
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
        <p className="py-6 text-center text-xs text-zinc-500">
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
    <Card className="border-white/10 bg-zinc-950/70">
      <CardContent className="space-y-3 p-5">
        <div className="flex items-center justify-between gap-3">
          <span className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
            {item.date}
          </span>
          {item.my_answer != null && (
            <span
              className={
                "rounded-full px-2 py-0.5 text-[11px] font-medium " +
                (item.my_answer
                  ? "bg-emerald-500/15 text-emerald-300"
                  : "bg-rose-500/15 text-rose-300")
              }
            >
              you · {item.my_answer ? "Yes" : "No"}
            </span>
          )}
        </div>
        <p className="text-balance text-base text-zinc-100">{item.question_text}</p>
        {total > 0 && (
          <div className="flex items-center gap-3 text-xs text-zinc-400">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-rose-500/20">
              <div
                className="h-full bg-emerald-500/70"
                style={{ width: `${yesPct}%` }}
                aria-hidden
              />
            </div>
            <span className="tabular-nums">
              {yesPct}% Yes · {total.toLocaleString()} answers
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function HistorySkeleton({ compact = false }: { compact?: boolean }) {
  return (
    <Card className="border-white/10 bg-zinc-950/70">
      <CardContent className={compact ? "space-y-2 p-3" : "space-y-3 p-5"}>
        <Skeleton className="h-3 w-20 bg-white/5" />
        <Skeleton className="h-5 w-3/4 bg-white/5" />
        <Skeleton className="h-1.5 w-full bg-white/5" />
      </CardContent>
    </Card>
  );
}
