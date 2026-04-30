"use client";
import { createBrowserClient } from "@supabase/ssr";
import { supabaseEnv } from "../env";

let cached: ReturnType<typeof createBrowserClient> | null = null;

export function getSupabaseBrowserClient() {
  if (cached) return cached;
  const { url, anon, ok } = supabaseEnv();
  if (!ok) return null;
  cached = createBrowserClient(url!, anon!);
  return cached;
}
