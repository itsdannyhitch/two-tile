import Link from "next/link";
import { AccountMenu } from "@/components/AccountMenu";
import { getSupabaseRouteClient } from "@/lib/supabase/server";

export async function SiteHeader() {
  const supabase = await getSupabaseRouteClient();
  const { data } = supabase ? await supabase.auth.getUser() : { data: { user: null } };
  const user = data?.user ?? null;

  return (
    <header className="sticky top-0 z-30 w-full border-b border-white/[0.06] bg-[rgba(5,5,5,0.7)] backdrop-blur-xl supports-[backdrop-filter]:bg-[rgba(5,5,5,0.55)]">
      <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between px-5">
        <Link
          href="/"
          prefetch
          className="group flex items-center gap-2.5 text-[15px] font-semibold tracking-tight text-zinc-100"
        >
          <span
            aria-hidden
            className="grid h-7 w-7 place-items-center rounded-lg bg-gradient-to-br from-white/95 to-zinc-300 text-[14px] text-zinc-950 shadow-[0_1px_0_rgba(255,255,255,0.4)_inset,0_4px_12px_-2px_rgba(0,0,0,0.4)] transition group-hover:scale-[1.04]"
          >
            ◐
          </span>
          <span>Two-Tile</span>
        </Link>
        <nav className="flex items-center gap-1 text-sm">
          <NavLink href="/">Today</NavLink>
          <NavLink href="/history">History</NavLink>
          <NavLink href="/about">About</NavLink>
          <div className="ml-2 h-5 w-px bg-white/10" aria-hidden />
          <AccountMenu email={user?.email ?? null} />
        </nav>
      </div>
    </header>
  );
}

function NavLink({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      prefetch
      className="rounded-md px-2.5 py-1.5 text-zinc-400 transition hover:bg-white/5 hover:text-zinc-100"
    >
      {children}
    </Link>
  );
}
