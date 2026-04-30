"use client";
import { useState, useRef, useEffect } from "react";
import Link from "next/link";

type Props = { email: string | null };

export function AccountMenu({ email }: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    window.addEventListener("mousedown", onClick);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", onClick);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!email) {
    return (
      <div className="ml-1 flex items-center gap-1">
        <Link
          href="/signin"
          className="rounded-md px-2.5 py-1.5 text-sm text-zinc-400 transition hover:bg-white/5 hover:text-zinc-100"
        >
          Sign in
        </Link>
        <Link
          href="/signup"
          className="rounded-lg bg-zinc-50 px-3 py-1.5 text-sm font-medium text-zinc-950 shadow-[0_1px_0_rgba(255,255,255,0.4)_inset,0_2px_8px_-2px_rgba(0,0,0,0.5)] transition hover:bg-white"
        >
          Sign up
        </Link>
      </div>
    );
  }

  const initial = (email[0] ?? "?").toUpperCase();
  return (
    <div ref={ref} className="relative ml-1">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-zinc-200 to-zinc-400 text-sm font-medium text-zinc-950 shadow-[0_1px_0_rgba(255,255,255,0.5)_inset] transition hover:scale-[1.04]"
      >
        {initial}
      </button>
      {open && (
        <div
          role="menu"
          className="glass absolute right-0 mt-2 w-60 origin-top-right rounded-2xl p-1.5 text-sm"
        >
          <div className="px-3 pt-2 pb-1 text-xs text-zinc-500">Signed in as</div>
          <div className="truncate px-3 pb-2 text-sm text-zinc-200">{email}</div>
          <div className="my-1 h-px bg-white/10" />
          <Link
            role="menuitem"
            href="/history"
            onClick={() => setOpen(false)}
            className="block rounded-lg px-3 py-2 text-zinc-300 transition hover:bg-white/5 hover:text-zinc-50"
          >
            Your history
          </Link>
          <form action="/auth/signout" method="post">
            <button
              type="submit"
              role="menuitem"
              className="w-full rounded-lg px-3 py-2 text-left text-zinc-300 transition hover:bg-white/5 hover:text-zinc-50"
            >
              Sign out
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
