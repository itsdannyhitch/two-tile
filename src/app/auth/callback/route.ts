// Magic-link / OAuth callback. Exchanges the `code` query param for a session
// cookie, then redirects to ?next= (or `/` if none).
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseRouteClient } from "@/lib/supabase/server";

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const next = url.searchParams.get("next") ?? "/";

  if (!code) {
    return NextResponse.redirect(new URL("/signin", url.origin));
  }

  const supabase = await getSupabaseRouteClient();
  if (!supabase) {
    return NextResponse.redirect(new URL("/signin?error=config", url.origin));
  }

  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    const dest = new URL("/signin", url.origin);
    dest.searchParams.set("error", "callback");
    return NextResponse.redirect(dest);
  }

  return NextResponse.redirect(new URL(next, url.origin));
}
