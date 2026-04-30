import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { supabaseEnv } from "../env";

// Server client tied to the request's cookies (used by route handlers and
// server components). Reads/writes auth cookies for anonymous sessions.
export async function getSupabaseRouteClient() {
  const { url, anon, ok } = supabaseEnv();
  if (!ok) return null;
  const store = await cookies();
  return createServerClient(url!, anon!, {
    cookies: {
      getAll() {
        return store.getAll().map((c) => ({ name: c.name, value: c.value }));
      },
      setAll(cookiesToSet) {
        for (const c of cookiesToSet) {
          try {
            store.set(c.name, c.value, c.options);
          } catch {
            // setting cookies in a server component is not allowed; safe to ignore.
          }
        }
      },
    },
  });
}

// Service-role client for privileged operations: seeding, picking the daily
// question, atomic upserts. Never expose this client to the browser.
export function getSupabaseServiceClient() {
  const { url, service } = supabaseEnv();
  if (!url || !service) return null;
  return createClient(url, service, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
