import { Redis } from "@upstash/redis";
import { Ratelimit } from "@upstash/ratelimit";
import { redisEnv } from "./env";

let cached: Redis | null = null;

export function getRedis(): Redis | null {
  if (cached) return cached;
  const { url, token, ok } = redisEnv();
  if (!ok) return null;
  cached = new Redis({ url: url!, token: token! });
  return cached;
}

// Cache key helpers
export const cacheKeys = {
  question: (date: string) => `q:${date}`,
  globe: (date: string) => `globe:${date}`,
  search: (q: string) => `s:${q.toLowerCase()}`,
  pairing: (date: string, userId: string) => `pair:${date}:${userId}`,
};

// In-memory fallback for environments without Upstash configured (e.g. local
// dev). Token-bucket-ish: enforces N requests per windowMs.
const memBuckets = new Map<string, { count: number; reset: number }>();

function memoryLimit(key: string, max: number, windowMs: number) {
  const now = Date.now();
  const b = memBuckets.get(key);
  if (!b || b.reset < now) {
    memBuckets.set(key, { count: 1, reset: now + windowMs });
    return { success: true, remaining: max - 1, reset: now + windowMs };
  }
  b.count += 1;
  if (b.count > max) {
    return { success: false, remaining: 0, reset: b.reset };
  }
  return { success: true, remaining: max - b.count, reset: b.reset };
}

export type LimiterName = "answer" | "stranger" | "search" | "read";

const RULES: Record<LimiterName, { max: number; windowMs: number }> = {
  answer: { max: 5, windowMs: 60_000 }, // 5 answer attempts / IP / minute
  stranger: { max: 30, windowMs: 60_000 },
  search: { max: 60, windowMs: 60_000 },
  read: { max: 240, windowMs: 60_000 },
};

const upstashLimiters = new Map<LimiterName, Ratelimit>();

export async function checkRateLimit(name: LimiterName, identifier: string) {
  const r = getRedis();
  const rule = RULES[name];
  if (!r) {
    return memoryLimit(`${name}:${identifier}`, rule.max, rule.windowMs);
  }
  let limiter = upstashLimiters.get(name);
  if (!limiter) {
    limiter = new Ratelimit({
      redis: r,
      limiter: Ratelimit.slidingWindow(rule.max, `${rule.windowMs} ms`),
      analytics: false,
      prefix: `rl:${name}`,
    });
    upstashLimiters.set(name, limiter);
  }
  const res = await limiter.limit(identifier);
  return { success: res.success, remaining: res.remaining, reset: res.reset };
}
