# Two-Tile

> One question. Same day. Every human on Earth.

Every UTC midnight, a deep, uncomfortable, human question drops. You answer
**Yes** or **No**. Locked permanently. Then the globe lights up — country by
country — and you get one sentence from a stranger who answered the opposite
of you. No chat, no profile, gone tomorrow.

## Stack

- **Next.js 16** (App Router, Turbopack) + **TypeScript** + **Tailwind v4**
- **ShadCN UI** (Radix primitives) + **sonner** for toasts
- **Supabase** — Postgres + RLS + anonymous auth
- **Upstash Redis** — rate limiting + hot caches
- **globe.gl** + **three.js** — the live globe (lazy-loaded)
- **SWR** — client cache + cursor-paginated infinite scroll

## Performance baked in

| Concern | How |
|---|---|
| Prefetch next page (ahead of scroll) | `IntersectionObserver` with `800px` rootMargin in `HistoryList` |
| Lazy load media + components | `next/dynamic({ ssr: false })` for the 3D globe + skeleton loader |
| Skeleton loaders (no spinners) | `<Skeleton/>` placeholders for globe, history rows, streak badge |
| Blazing fast search | Postgres `pg_trgm` GIN index + Upstash Redis 60s cache + debounce |
| Instantaneous UI feedback | SWR optimistic mutation in `AnswerFlow.submit` |
| Cursor-based pagination | `/api/history` keys on `date < cursor`, never `OFFSET` |
| Rate limiting (per IP/user) | `@upstash/ratelimit` sliding window in `lib/redis.ts` |
| Lazy rendering | Globe + stranger + stats only fetch *after* the answer locks |
| Efficient state management | SWR + server prefetch on `/page` (no Redux/Zustand needed) |
| Prefetch critical data | `Promise.all` of question + stats + answer on first server render |
| Soft-realtime globe | SWR polls `/api/stats` every 8s with 5s Redis SWR cache |

## Setup

1. **Clone & install:**
   ```bash
   npm install
   cp .env.example .env.local
   # fill in Supabase + Upstash values
   ```

2. **Apply the migration:** open the Supabase SQL editor and paste
   [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql).
   Or with the Supabase CLI:
   ```bash
   supabase db push
   ```

3. **Seed the question bank:**
   ```bash
   curl -X POST $NEXT_PUBLIC_SITE_URL/api/seed -H "x-seed-token: $SEED_TOKEN"
   ```

4. **Run:**
   ```bash
   npm run dev
   ```

## API surface

| Method | Path | Notes |
|---|---|---|
| `GET` | `/api/question/today` | Today's question (CDN-cached 1h) |
| `GET` | `/api/answer` | Your locked answer for today (or null) |
| `POST` | `/api/answer` | Lock in Yes/No + optional one-sentence reason |
| `GET` | `/api/stats` | Country breakdown for the globe |
| `GET` | `/api/stranger` | One opposite-answer sentence (cached per-user/day) |
| `GET` | `/api/history` | Cursor-paginated past questions (`?cursor=YYYY-MM-DD`) |
| `GET` | `/api/search` | Trigram + Redis-cached question search |
| `GET` | `/api/streak` | Your streak from `profiles` |
| `POST` | `/api/seed` | One-shot bank insert (`x-seed-token` required) |

## Files at a glance

```
src/
├─ app/
│  ├─ layout.tsx           # Geist + dark theme + Toaster + SiteHeader
│  ├─ page.tsx             # Server-rendered prefetch of question + stats + my-answer
│  ├─ history/page.tsx     # Cursor-paginated history with debounced search
│  ├─ about/page.tsx
│  └─ api/...              # Route handlers (see table above)
├─ components/
│  ├─ AnswerFlow.tsx       # State machine: pre-answer → optimistic lock → globe → stranger
│  ├─ GlobeViz.tsx         # Heavy 3D bundle, dynamic-imported only client-side
│  ├─ GlobeSkeleton.tsx
│  ├─ HistoryList.tsx      # SWR Infinite + IntersectionObserver prefetch
│  ├─ SearchBar.tsx        # 200ms debounced
│  ├─ StreakBadge.tsx, SiteHeader.tsx, CountdownToMidnight.tsx
│  └─ ui/...               # ShadCN primitives
├─ lib/
│  ├─ daily.ts             # Daily-question selector w/ Redis cache + Supabase fallback
│  ├─ redis.ts             # Upstash client + sliding-window rate limiters + memory fallback
│  ├─ supabase/{server,browser}.ts
│  ├─ questions.ts         # 120-question bank
│  ├─ countries.ts, country-coords.ts
│  ├─ date.ts, fetcher.ts, env.ts, responses.ts, types.ts
└─ proxy.ts                # Next 16 "proxy" (formerly middleware) — Supabase session refresh
```

## Roadmap (post-V1)

- Pro tier — full demographic breakdown, 10 stranger sentences/day, complete answer history.
- Groups — private rooms, friend-group splits.
- Brand-sponsored questions with a small "presented by" tag.
- Personal truth map (after 30 days of answers).
