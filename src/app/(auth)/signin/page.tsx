import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/AuthForm";
import { getSupabaseRouteClient } from "@/lib/supabase/server";

type Search = Promise<{ next?: string }>;

export default async function SignInPage({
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
          Welcome back.
        </h1>
        <p className="text-sm leading-relaxed text-zinc-400">
          Sign in to lock in today&apos;s answer and watch the world wake up.
        </p>
      </div>
      <AuthForm mode="signin" next={next} />
      <p className="text-center text-sm text-zinc-500">
        New to Two-Tile?{" "}
        <Link
          href={`/signup${next !== "/" ? `?next=${encodeURIComponent(next)}` : ""}`}
          className="text-zinc-200 underline-offset-4 transition hover:underline"
        >
          Create an account
        </Link>
      </p>
    </div>
  );
}
