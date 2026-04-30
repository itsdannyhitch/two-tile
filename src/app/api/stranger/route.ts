import { headers } from "next/headers";
import { todayUtc, isValidDate } from "@/lib/date";
import { checkRateLimit, getRedis, cacheKeys } from "@/lib/redis";
import { getSupabaseRouteClient, getSupabaseServiceClient } from "@/lib/supabase/server";
import { inferIp } from "@/lib/countries";
import { json, error, tooManyRequests } from "@/lib/responses";
import type { Stranger } from "@/lib/types";

export const dynamic = "force-dynamic";

// One sentence from a real stranger who answered the opposite of you, from a
// random country. Cached per (date, user) so we always show the same person.
export async function GET(req: Request) {
  const h = await headers();
  const ip = inferIp(h);
  const rl = await checkRateLimit("stranger", `ip:${ip}`);
  if (!rl.success) return tooManyRequests(rl.reset);

  const supabase = await getSupabaseRouteClient();
  if (!supabase) return json({ stranger: null });

  const { data: userRes } = await supabase.auth.getUser();
  if (!userRes.user) return json({ stranger: null });

  const url = new URL(req.url);
  const dateParam = url.searchParams.get("date");
  const date = dateParam && isValidDate(dateParam) ? dateParam : todayUtc();

  // Need the user's own answer to find the opposite.
  const { data: my } = await supabase
    .from("answers")
    .select("id, answer")
    .eq("date", date)
    .eq("user_id", userRes.user.id)
    .maybeSingle();
  if (!my) return error("You haven't answered yet", 412);

  // Cached pairing
  const redis = getRedis();
  const cacheKey = cacheKeys.pairing(date, userRes.user.id);
  if (redis) {
    const cached = await redis.get<Stranger>(cacheKey);
    if (cached) return json({ stranger: cached });
  }

  // Pull a random opposite-answer with a non-empty reason. We do this with
  // service-role so the lookup isn't blocked by per-user RLS.
  const service = getSupabaseServiceClient() ?? supabase;
  const { data: candidates, error: qErr } = await service
    .from("answers")
    .select("id, answer, reason, country_code")
    .eq("date", date)
    .eq("answer", !my.answer)
    .not("reason", "is", null)
    .neq("user_id", userRes.user.id)
    .limit(50);

  if (qErr) return error(qErr.message, 500);
  const pool = (candidates ?? []).filter((c) => (c.reason ?? "").trim().length > 0);
  if (pool.length === 0) return json({ stranger: null });

  const pick = pool[Math.floor(Math.random() * pool.length)];
  const stranger: Stranger = {
    answer: pick.answer as boolean,
    reason: (pick.reason as string).trim(),
    country_code: (pick.country_code as string) ?? null,
  };

  // Persist so the same stranger shows up tomorrow.
  await service.from("pairings").upsert(
    { date, user_id: userRes.user.id, stranger_answer_id: pick.id },
    { onConflict: "date,user_id" },
  );
  if (redis) await redis.set(cacheKey, stranger, { ex: 60 * 60 * 24 });

  return json({ stranger });
}
