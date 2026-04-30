import { redirect } from "next/navigation";
import { HistoryView } from "@/components/HistoryView";
import { getSupabaseRouteClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function HistoryPage() {
  const supabase = await getSupabaseRouteClient();
  if (!supabase) redirect("/signin");
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/signin?next=/history");

  return (
    <main className="mx-auto w-full max-w-3xl px-4 pb-20 pt-12">
      <header className="mb-8 space-y-3">
        <p className="eyebrow text-zinc-500">History</p>
        <h1 className="display text-balance text-3xl font-semibold text-zinc-50 sm:text-[2.5rem]">
          Every question. Every day.
        </h1>
        <p className="max-w-xl text-[15px] leading-relaxed text-zinc-400">
          A scrolling archive of the world&apos;s answers. Cursor-paginated; the
          next page prefetches before you reach it.
        </p>
      </header>
      <HistoryView />
    </main>
  );
}
