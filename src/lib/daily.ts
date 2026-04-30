// Server-side helpers for resolving the daily question, with Redis caching
// and a Supabase-backed bank.
import { getRedis, cacheKeys } from "./redis";
import { getSupabaseServiceClient } from "./supabase/server";
import { questionForOrd, QUESTION_BANK } from "./questions";
import { epochDayIndex, todayUtc } from "./date";
import type { DailyQuestion, GlobeStats, Question, IsoDate } from "./types";

// Stub question used when Supabase isn't configured. Lets the UI render in
// local-dev / preview without credentials.
function stubQuestion(date: IsoDate): Question {
  const ord = epochDayIndex(date);
  return {
    id: `stub:${date}`,
    ord,
    text: questionForOrd(ord),
  };
}

export async function getDailyQuestion(date: IsoDate = todayUtc()): Promise<DailyQuestion> {
  const redis = getRedis();
  if (redis) {
    const cached = await redis.get<DailyQuestion>(cacheKeys.question(date));
    if (cached) return cached;
  }

  const supabase = getSupabaseServiceClient();
  if (!supabase) {
    return { date, question: stubQuestion(date) };
  }

  // Fast path: existing mapping
  const { data: existing } = await supabase
    .from("daily_questions")
    .select("date, questions:question_id (id, ord, text)")
    .eq("date", date)
    .maybeSingle();

  if (existing && existing.questions) {
    const q = existing.questions as unknown as Question;
    const out: DailyQuestion = { date, question: q };
    if (redis) await redis.set(cacheKeys.question(date), out, { ex: 60 * 60 * 24 });
    return out;
  }

  // Slow path: pick by ord = epoch_day % bank_size, lazily insert mapping.
  const idx = ((epochDayIndex(date) % QUESTION_BANK.length) + QUESTION_BANK.length) %
    QUESTION_BANK.length;
  const { data: q } = await supabase
    .from("questions")
    .select("id, ord, text")
    .eq("ord", idx)
    .maybeSingle();

  if (!q) {
    // Bank not seeded yet — fall back to stub.
    return { date, question: stubQuestion(date) };
  }

  await supabase.from("daily_questions").insert({ date, question_id: q.id });
  const out: DailyQuestion = { date, question: q as Question };
  if (redis) await redis.set(cacheKeys.question(date), out, { ex: 60 * 60 * 24 });
  return out;
}

export async function getGlobeStats(date: IsoDate): Promise<GlobeStats> {
  const redis = getRedis();
  if (redis) {
    const cached = await redis.get<GlobeStats>(cacheKeys.globe(date));
    if (cached) return cached;
  }

  const supabase = getSupabaseServiceClient();
  if (!supabase) {
    return { date, total_yes: 0, total_no: 0, countries: [] };
  }

  const { data } = await supabase
    .from("country_stats")
    .select("country_code, yes_count, no_count")
    .eq("date", date)
    .order("country_code");
  const countries = (data ?? []).map((r) => ({
    country_code: r.country_code as string,
    yes_count: r.yes_count as number,
    no_count: r.no_count as number,
  }));
  const total_yes = countries.reduce((s, c) => s + c.yes_count, 0);
  const total_no = countries.reduce((s, c) => s + c.no_count, 0);
  const out: GlobeStats = { date, total_yes, total_no, countries };
  // Short TTL: stats update every answer. We rely on cache-busting on writes.
  if (redis) await redis.set(cacheKeys.globe(date), out, { ex: 5 });
  return out;
}

export async function invalidateGlobeStats(date: IsoDate) {
  const redis = getRedis();
  if (redis) await redis.del(cacheKeys.globe(date));
}
