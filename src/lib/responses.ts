import { NextResponse } from "next/server";

export function json<T>(data: T, init?: ResponseInit) {
  return NextResponse.json(data, init);
}

export function error(message: string, status = 400, extra?: Record<string, unknown>) {
  return NextResponse.json({ error: message, ...extra }, { status });
}

export function tooManyRequests(reset?: number) {
  const retryAfter = reset ? Math.max(1, Math.ceil((reset - Date.now()) / 1000)) : 60;
  return NextResponse.json(
    { error: "Rate limit exceeded. Slow down." },
    { status: 429, headers: { "Retry-After": String(retryAfter) } },
  );
}
