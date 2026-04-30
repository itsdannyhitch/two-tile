"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";

type Mode = "signin" | "signup";

type Props = {
  mode: Mode;
  next?: string;
};

export function AuthForm({ mode, next = "/" }: Props) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, start] = useTransition();
  const [magicSent, setMagicSent] = useState(false);

  async function submitPassword(e: React.FormEvent) {
    e.preventDefault();
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      toast.error("Auth is not configured.");
      return;
    }

    start(async () => {
      try {
        if (mode === "signup") {
          const { error } = await supabase.auth.signUp({
            email,
            password,
            options: {
              emailRedirectTo:
                typeof window !== "undefined"
                  ? `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`
                  : undefined,
            },
          });
          if (error) throw error;
          toast.success("Account created. Check your email if confirmation is required.");
        } else {
          const { error } = await supabase.auth.signInWithPassword({
            email,
            password,
          });
          if (error) throw error;
          toast.success("Welcome back.");
        }
        router.push(next);
        router.refresh();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Could not sign in.");
      }
    });
  }

  async function sendMagicLink() {
    if (!email) {
      toast.error("Enter your email first.");
      return;
    }
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      toast.error("Auth is not configured.");
      return;
    }
    start(async () => {
      try {
        const { error } = await supabase.auth.signInWithOtp({
          email,
          options: {
            shouldCreateUser: mode === "signup",
            emailRedirectTo:
              typeof window !== "undefined"
                ? `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`
                : undefined,
          },
        });
        if (error) throw error;
        setMagicSent(true);
        toast.success("Magic link sent. Check your inbox.");
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Could not send link.");
      }
    });
  }

  if (magicSent) {
    return (
      <div className="glass space-y-4 rounded-3xl p-8 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-zinc-800/60 text-2xl">
          ✦
        </div>
        <h2 className="text-lg font-medium text-zinc-100">Check your email</h2>
        <p className="text-sm leading-relaxed text-zinc-400">
          We sent a sign-in link to{" "}
          <span className="text-zinc-200">{email}</span>. Click it to finish
          {mode === "signup" ? " creating your account" : " signing in"}.
        </p>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setMagicSent(false)}
          className="text-zinc-400 hover:text-zinc-100"
        >
          Use a different email
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={submitPassword} className="glass space-y-5 rounded-3xl p-7">
      <div className="space-y-1.5">
        <label htmlFor="email" className="eyebrow text-zinc-500">
          Email
        </label>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@somewhere.earth"
          className="h-12 rounded-xl border-white/10 bg-black/40 text-base placeholder:text-zinc-600"
        />
      </div>
      <div className="space-y-1.5">
        <label htmlFor="password" className="eyebrow text-zinc-500">
          Password
        </label>
        <Input
          id="password"
          type="password"
          autoComplete={mode === "signup" ? "new-password" : "current-password"}
          required
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder={mode === "signup" ? "At least 8 characters" : "••••••••"}
          className="h-12 rounded-xl border-white/10 bg-black/40 text-base placeholder:text-zinc-600"
        />
      </div>
      <Button
        type="submit"
        disabled={pending}
        className="h-12 w-full rounded-xl bg-zinc-50 text-[15px] font-medium text-zinc-950 shadow-[0_1px_0_rgba(255,255,255,0.4)_inset,0_8px_20px_-4px_rgba(0,0,0,0.6)] transition hover:bg-white disabled:opacity-60"
      >
        {pending ? "…" : mode === "signup" ? "Create account" : "Sign in"}
      </Button>
      <div className="flex items-center gap-3 text-[11px] uppercase tracking-[0.22em] text-zinc-600">
        <div className="h-px flex-1 bg-white/10" />
        <span>or</span>
        <div className="h-px flex-1 bg-white/10" />
      </div>
      <Button
        type="button"
        variant="ghost"
        disabled={pending}
        onClick={sendMagicLink}
        className="h-12 w-full rounded-xl border border-white/10 bg-transparent text-[15px] font-medium text-zinc-200 transition hover:border-white/20 hover:bg-white/5"
      >
        Email me a magic link
      </Button>
    </form>
  );
}
