import { headers } from "next/headers";
import { checkRateLimit } from "@/lib/redis";
import { getSupabaseRouteClient, getSupabaseServiceClient } from "@/lib/supabase/server";
import { inferIp } from "@/lib/countries";
import { json, tooManyRequests } from "@/lib/responses";
import type { HistoryItem, Paginated } from "@/lib/types";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 12;

// Cursor-based pagination over the daily_questions table (newest first).
// The cursor is the ISO date string of the last item returned.
export async function GET(req: Request) {
  const h = await headers();
  const rl = await checkRateLimit("read", `ip:${inferIp(h)}`);
  if (!rl.success) return tooManyRequests(rl.reset);

  const url = new URL(req.url);
  const cursor = url.searchParams.get("cursor"); // ISO date or null
  const supabase = await getSupabaseRouteClient();
  if (!supabase) {
    const empty: Paginated<HistoryItem> = { items: [], next_cursor: null };
    return json(empty);
  }

  const service = getSupabaseServiceClient() ?? supabase;

  let query = service
    .from("daily_questions")
    .select("date, questions:question_id (id, text)")
    .order("date", { ascending: false })
    .limit(PAGE_SIZE + 1); // fetch one extra to detect next page
  if (cursor) query = query.lt("date", cursor);

  const { data: rows, error: qErr } = await query;
  if (qErr) {
    return json({ items: [], next_cursor: null, error: qErr.message }, { status: 500 });
  }

  const sliced = (rows ?? []).slice(0, PAGE_SIZE);
  const next_cursor =
    (rows ?? []).length > PAGE_SIZE ? sliced[sliced.length - 1].date : null;

  if (sliced.length === 0) {
    const empty: Paginated<HistoryItem> = { items: [], next_cursor: null };
    return json(empty);
  }

  const dates = sliced.map((r) => r.date as string);

  // Fetch country_stats aggregated per date in one query.
  const { data: stats } = await service
    .from("country_stats")
    .select("date, yes_count, no_count")
    .in("date", dates);
  const totals = new Map<string, { yes: number; no: number }>();
  for (const s of stats ?? []) {
    const t = totals.get(s.date as string) ?? { yes: 0, no: 0 };
    t.yes += s.yes_count as number;
    t.no += s.no_count as number;
    totals.set(s.date as string, t);
  }

  // Fetch the user's own answers in one query.
  const { data: userRes } = await supabase.auth.getUser();
  const mine = new Map<string, { answer: boolean; reason: string | null }>();
  if (userRes.user) {
    const { data: myAns } = await supabase
      .from("answers")
      .select("date, answer, reason")
      .eq("user_id", userRes.user.id)
      .in("date", dates);
    for (const a of myAns ?? []) {
      mine.set(a.date as string, {
        answer: a.answer as boolean,
        reason: (a.reason as string) ?? null,
      });
    }
  }

  const items: HistoryItem[] = sliced.map((r) => {
    const q = (r.questions as unknown as { id: string; text: string }) ?? null;
    const t = totals.get(r.date as string) ?? { yes: 0, no: 0 };
    const m = mine.get(r.date as string);
    return {
      date: r.date as string,
      question_id: q?.id ?? "",
      question_text: q?.text ?? "",
      total_yes: t.yes,
      total_no: t.no,
      my_answer: m?.answer ?? null,
      my_reason: m?.reason ?? null,
    };
  });

  const out: Paginated<HistoryItem> = { items, next_cursor };
  return json(out, {
    headers: { "Cache-Control": "private, s-maxage=15, stale-while-revalidate=60" },
  });
}
