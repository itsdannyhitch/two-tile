import { headers } from "next/headers";
import { QUESTION_BANK } from "@/lib/questions";
import { getSupabaseServiceClient } from "@/lib/supabase/server";
import { json, error } from "@/lib/responses";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// One-shot endpoint to seed the question bank. Protected by a shared secret
// so anyone can hit /api/seed but only callers with the right header succeed.
//
//   curl -X POST $URL/api/seed -H "x-seed-token: $SEED_TOKEN"
export async function POST() {
  const h = await headers();
  const provided = h.get("x-seed-token");
  const expected = process.env.SEED_TOKEN;
  if (!expected || provided !== expected) return error("Forbidden", 403);

  const supabase = getSupabaseServiceClient();
  if (!supabase) return error("Backend not configured", 503);

  const rows = QUESTION_BANK.map((text, ord) => ({ ord, text }));
  const { error: upErr } = await supabase
    .from("questions")
    .upsert(rows, { onConflict: "ord" });
  if (upErr) return error(upErr.message, 500);
  return json({ inserted: rows.length });
}

export async function GET() {
  return json({ ok: true, bank_size: QUESTION_BANK.length });
}
