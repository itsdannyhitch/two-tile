import { headers } from "next/headers";
import { checkRateLimit, getRedis, cacheKeys } from "@/lib/redis";
import { getSupabaseServiceClient } from "@/lib/supabase/server";
import { inferIp } from "@/lib/countries";
import { json, tooManyRequests } from "@/lib/responses";

export const dynamic = "force-dynamic";

// Fast search across the question bank, accelerated by:
//   - Postgres trigram index (gin_trgm_ops on questions.text) → ILIKE is fast
//   - Upstash Redis cache keyed on the lowercased query (60s TTL)
//   - Strict result cap (20)
export async function GET(req: Request) {
  const h = await headers();
  const ip = inferIp(h);
  const rl = await checkRateLimit("search", `ip:${ip}`);
  if (!rl.success) return tooManyRequests(rl.reset);

  const url = new URL(req.url);
  const q = (url.searchParams.get("q") ?? "").trim().slice(0, 100);
  if (!q) return json({ items: [] });

  const redis = getRedis();
  if (redis) {
    const cached = await redis.get<{ items: { id: string; text: string }[] }>(
      cacheKeys.search(q),
    );
    if (cached) return json(cached);
  }

  const supabase = getSupabaseServiceClient();
  if (!supabase) return json({ items: [] });

  const { data, error: err } = await supabase
    .from("questions")
    .select("id, text")
    .ilike("text", `%${q}%`)
    .limit(20);
  if (err) return json({ items: [], error: err.message }, { status: 500 });
  const out = { items: (data ?? []) as { id: string; text: string }[] };
  if (redis) await redis.set(cacheKeys.search(q), out, { ex: 60 });
  return json(out, {
    headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=120" },
  });
}
