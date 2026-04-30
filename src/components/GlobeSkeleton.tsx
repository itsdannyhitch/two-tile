"use client";
import { Skeleton } from "@/components/ui/skeleton";

// Skeleton placeholder while globe.gl loads. Mimics the rounded panel frame
// + a soft disc so layout doesn't shift.
export function GlobeSkeleton() {
  return (
    <div className="relative h-[420px] w-full overflow-hidden rounded-3xl border border-white/[0.06] bg-gradient-to-b from-[#0b0b0d] to-[#050506] sm:h-[520px]">
      <div className="absolute left-4 top-4">
        <Skeleton className="h-6 w-28 rounded-full bg-white/[0.04]" />
      </div>
      <div
        aria-hidden
        className="absolute inset-0 flex items-center justify-center"
      >
        <div className="relative h-72 w-72 animate-pulse rounded-full bg-[radial-gradient(circle_at_30%_30%,rgba(91,140,255,0.18),rgba(20,20,30,0.4)_60%,transparent)]">
          <div className="absolute inset-0 rounded-full ring-1 ring-white/5" />
        </div>
      </div>
    </div>
  );
}
