import { headers } from "next/headers";
import { z } from "zod";
import { getDailyQuestion, invalidateGlobeStats } from "@/lib/daily";
import { todayUtc } from "@/lib/date";
import { checkRateLimit } from "@/lib/redis";
import { getSupabaseRouteClient, getSupabaseServiceClient } from "@/lib/supabase/server";
import { inferCountry, inferIp } from "@/lib/countries";
import { json, error, tooManyRequests } from "@/lib/responses";

export const dynamic = "force-dynamic";

const Body = z.object({
  answer: z.boolean(),
  reason: z.string().trim().max(280).optional().default(""),
});

export async function POST(req: Request) {
  const h = await headers();
  const ip = inferIp(h);
  const country = inferCountry(h);

  const rl = await checkRateLimit("answer", `ip:${ip}`);
  if (!rl.success) return tooManyRequests(rl.reset);

  const supabase = await getSupabaseRouteClient();
  if (!supabase) return error("Backend not configured", 503);

  // Ensure an anonymous session exists for this visitor.
  const { data: userRes } = await supabase.auth.getUser();
  let user = userRes.user;
  if (!user) {
    const { data: signed, error: signErr } = await supabase.auth.signInAnonymously();
    if (signErr || !signed.user) return error("Could not create anonymous session", 500);
    user = signed.user;
  }

  const userRl = await checkRateLimit("answer", `user:${user.id}`);
  if (!userRl.success) return tooManyRequests(userRl.reset);

  const body = await req.json().catch(() => null);
  const parsed = Body.safeParse(body);
  if (!parsed.success) return error("Invalid body", 400, { issues: parsed.error.issues });

  const date = todayUtc();
  const dq = await getDailyQuestion(date);

  // Use the authenticated client so RLS applies (the user can only insert
  // their own answer). The unique (date, user_id) constraint enforces lock.
  const { data: inserted, error: insErr } = await supabase
    .from("answers")
    .insert({
      date,
      question_id: dq.question.id,
      user_id: user.id,
      answer: parsed.data.answer,
      reason: parsed.data.reason || null,
      country_code: country,
    })
    .select("id, date, question_id, answer, reason, country_code, created_at")
    .single();

  if (insErr) {
    if (insErr.code === "23505") {
      // Already answered today: return the existing locked answer.
      const service = getSupabaseServiceClient();
      const client = service ?? supabase;
      const { data: existing } = await client
        .from("answers")
        .select("id, date, question_id, answer, reason, country_code, created_at")
        .eq("date", date)
        .eq("user_id", user.id)
        .single();
      if (existing) {
        return json({ answer: existing, locked: true, already: true });
      }
    }
    return error(insErr.message, 500);
  }

  await invalidateGlobeStats(date);
  return json({ answer: inserted, locked: true, already: false });
}

// GET — return the user's locked answer for today (if any)
export async function GET() {
  const h = await headers();
  const ip = inferIp(h);
  const rl = await checkRateLimit("read", `ip:${ip}`);
  if (!rl.success) return tooManyRequests(rl.reset);

  const supabase = await getSupabaseRouteClient();
  if (!supabase) return json({ answer: null });
  const { data: userRes } = await supabase.auth.getUser();
  if (!userRes.user) return json({ answer: null });

  const date = todayUtc();
  const { data } = await supabase
    .from("answers")
    .select("id, date, question_id, answer, reason, country_code, created_at")
    .eq("date", date)
    .eq("user_id", userRes.user.id)
    .maybeSingle();

  return json({ answer: data ?? null });
}
