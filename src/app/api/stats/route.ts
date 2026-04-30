import { headers } from "next/headers";
import { getGlobeStats } from "@/lib/daily";
import { isValidDate, todayUtc } from "@/lib/date";
import { checkRateLimit } from "@/lib/redis";
import { inferIp } from "@/lib/countries";
import { json, tooManyRequests } from "@/lib/responses";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const h = await headers();
  const ip = inferIp(h);
  const rl = await checkRateLimit("read", `ip:${ip}`);
  if (!rl.success) return tooManyRequests(rl.reset);

  const url = new URL(req.url);
  const dateParam = url.searchParams.get("date");
  const date = dateParam && isValidDate(dateParam) ? dateParam : todayUtc();
  const stats = await getGlobeStats(date);
  return json(stats, {
    headers: {
      // Tiny TTL so the globe still feels live but doesn't hammer the DB.
      "Cache-Control": "public, s-maxage=5, stale-while-revalidate=30",
    },
  });
}
