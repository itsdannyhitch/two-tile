"use client";
import { useSyncExternalStore } from "react";
import { nextMidnightUtcMs } from "@/lib/date";

function subscribe(cb: () => void) {
  const id = setInterval(cb, 1000);
  return () => clearInterval(id);
}

export function CountdownToMidnight() {
  const ms = useSyncExternalStore(
    subscribe,
    () => nextMidnightUtcMs(),
    () => null,
  );
  if (ms == null) return null;
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = String(Math.floor(total / 3600)).padStart(2, "0");
  const m = String(Math.floor((total % 3600) / 60)).padStart(2, "0");
  const s = String(total % 60).padStart(2, "0");
  return (
    <span
      className="inline-flex items-center gap-2 text-[12px] text-zinc-500"
      suppressHydrationWarning
    >
      <span aria-hidden className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400/80" />
      <span>
        next question in{" "}
        <span className="tabular text-zinc-300">
          {h}:{m}:{s}
        </span>{" "}
        UTC
      </span>
    </span>
  );
}
