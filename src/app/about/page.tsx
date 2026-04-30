import { Card, CardContent } from "@/components/ui/card";

export const metadata = {
  title: "About · Two-Tile",
  description: "What Two-Tile is and how it works.",
};

export default function AboutPage() {
  return (
    <main className="mx-auto w-full max-w-2xl px-4 pb-16 pt-8">
      <h1 className="mb-6 text-3xl font-semibold tracking-tight text-zinc-100">
        Two-Tile
      </h1>
      <div className="space-y-4 text-zinc-300">
        <p>
          One question. Same day. Every human on Earth.
        </p>
        <p>
          At UTC midnight, a deep, uncomfortable, human question drops. You answer
          Yes or No. Your answer is locked permanently — you don&apos;t see the
          world&apos;s breakdown until you&apos;ve committed.
        </p>
        <p>
          Then the globe lights up, country by country, in real time. And one
          stranger from somewhere on Earth — who answered the opposite of you —
          appears with one sentence on why. That&apos;s it. No chat. No profile.
          Gone tomorrow.
        </p>

        <Card className="border-white/10 bg-zinc-950/70">
          <CardContent className="space-y-3 p-5 text-sm text-zinc-300">
            <h2 className="text-base font-semibold text-zinc-100">Pro &amp; Groups</h2>
            <ul className="list-disc space-y-1 pl-5">
              <li><strong>Pro ($4/mo):</strong> Full demographic breakdown, your
                complete answer history, ten stranger sentences instead of one.</li>
              <li><strong>Groups ($8/mo):</strong> Private rooms — answer the daily
                question with your friend group and see how you split.</li>
              <li><strong>Brand partnerships:</strong> Sponsored questions with a
                small &ldquo;presented by&rdquo; tag. Never intrusive.</li>
            </ul>
          </CardContent>
        </Card>

        <p className="text-xs text-zinc-500">
          Built with Next.js, Supabase, Upstash Redis, ShadCN UI, and globe.gl.
        </p>
      </div>
    </main>
  );
}
