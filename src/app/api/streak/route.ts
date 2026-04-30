import { headers } from "next/headers";
import { checkRateLimit } from "@/lib/redis";
import { getSupabaseRouteClient } from "@/lib/supabase/server";
import { inferIp } from "@/lib/countries";
import { json, tooManyRequests } from "@/lib/responses";

export const dynamic = "force-dynamic";

export async function GET() {
  const h = await headers();
  const rl = await checkRateLimit("read", `ip:${inferIp(h)}`);
  if (!rl.success) return tooManyRequests(rl.reset);

  const supabase = await getSupabaseRouteClient();
  if (!supabase) {
    return json({ profile: null });
  }
  const { data: userRes } = await supabase.auth.getUser();
  if (!userRes.user) return json({ profile: null });

  const { data } = await supabase
    .from("profiles")
    .select("id, country_code, current_streak, longest_streak, last_answered_date")
    .eq("id", userRes.user.id)
    .maybeSingle();

  return json({ profile: data ?? null });
}
