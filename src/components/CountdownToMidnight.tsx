"use client";
import { useSyncExternalStore } from "react";
import { nextMidnightUtcMs } from "@/lib/date";

// Subscribe to a 1Hz timer via useSyncExternalStore so we don't fire setState
// inside an effect (and hydration stays clean: SSR returns null, client tick
// returns the live countdown).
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
    <span className="font-mono text-xs text-zinc-400" suppressHydrationWarning>
      next question in {h}:{m}:{s} UTC
    </span>
  );
}
