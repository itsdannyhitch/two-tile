// Centralized environment variable access with friendly fallbacks.
// We never throw at import time so that local dev / build can run without
// real credentials. Each accessor returns a flag so callers can degrade
// gracefully (e.g. show stub data instead of 500'ing).

export function supabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
  const anon =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.SUPABASE_ANON_KEY;
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return { url, anon, service, ok: Boolean(url && anon) };
}

export function redisEnv() {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  return { url, token, ok: Boolean(url && token) };
}

export const APP_NAME = "Two-Tile";
