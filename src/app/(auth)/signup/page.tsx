import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/AuthForm";
import { getSupabaseRouteClient } from "@/lib/supabase/server";

type Search = Promise<{ next?: string }>;

export default async function SignUpPage({
  searchParams,
}: {
  searchParams: Search;
}) {
  const sp = await searchParams;
  const next = sp.next ?? "/";
  const supabase = await getSupabaseRouteClient();
  if (supabase) {
    const { data } = await supabase.auth.getUser();
    if (data.user) redirect(next);
  }

  return (
    <div className="w-full space-y-8">
      <div className="space-y-3 text-center">
        <p className="eyebrow text-zinc-500">Two-Tile</p>
        <h1 className="display text-3xl font-semibold text-zinc-50 sm:text-[2.5rem]">
          One question. Every day.
        </h1>
        <p className="text-sm leading-relaxed text-zinc-400">
          Create an account to keep your streak and answer history.
        </p>
      </div>
      <AuthForm mode="signup" next={next} />
      <p className="text-center text-sm text-zinc-500">
        Already have an account?{" "}
        <Link
          href={`/signin${next !== "/" ? `?next=${encodeURIComponent(next)}` : ""}`}
          className="text-zinc-200 underline-offset-4 transition hover:underline"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}
