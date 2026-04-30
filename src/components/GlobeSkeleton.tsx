"use client";
import { Skeleton } from "@/components/ui/skeleton";

// Skeleton placeholder while globe.gl loads. Mimics the rounded card frame
// and an indistinct disc so layout doesn't shift.
export function GlobeSkeleton() {
  return (
    <div className="relative h-[420px] w-full overflow-hidden rounded-xl border border-white/10 bg-gradient-to-b from-zinc-950 to-black sm:h-[520px]">
      <div className="absolute left-3 top-3">
        <Skeleton className="h-7 w-32 bg-white/5" />
      </div>
      <div className="absolute inset-0 flex items-center justify-center">
        <Skeleton className="h-72 w-72 rounded-full bg-white/5" />
      </div>
    </div>
  );
}
