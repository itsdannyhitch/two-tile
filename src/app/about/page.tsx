export const metadata = {
  title: "About · Two-Tile",
  description: "What Two-Tile is and how it works.",
};

export default function AboutPage() {
  return (
    <main className="mx-auto w-full max-w-2xl px-4 pb-20 pt-12">
      <header className="mb-10 space-y-3">
        <p className="eyebrow text-zinc-500">About</p>
        <h1 className="display text-balance text-4xl font-semibold text-zinc-50 sm:text-[3rem]">
          One question.
          <br />
          Same day. Every human on Earth.
        </h1>
      </header>

      <div className="space-y-6 text-[15px] leading-relaxed text-zinc-300">
        <p>
          At UTC midnight, a deep, uncomfortable, human question drops. You
          answer Yes or No. Your answer is locked permanently — you don&apos;t
          see the world&apos;s breakdown until you&apos;ve committed.
        </p>
        <p>
          Then the globe lights up, country by country, in real time. And one
          stranger from somewhere on Earth — who answered the opposite of you —
          appears with one sentence on why. That&apos;s it. No chat. No profile.
          Gone tomorrow.
        </p>

        <div className="glass space-y-4 rounded-3xl p-7">
          <p className="eyebrow text-zinc-500">Coming soon</p>
          <ul className="space-y-3 text-[15px] leading-relaxed text-zinc-300">
            <li>
              <strong className="text-zinc-100">Pro ($4/mo):</strong> Full
              demographic breakdown, your complete answer history, ten stranger
              sentences instead of one.
            </li>
            <li>
              <strong className="text-zinc-100">Groups ($8/mo):</strong> Private
              rooms — answer the daily question with your friend group and see
              how you split.
            </li>
            <li>
              <strong className="text-zinc-100">Brand partnerships:</strong>{" "}
              Sponsored questions with a small &ldquo;presented by&rdquo; tag.
              Never intrusive.
            </li>
          </ul>
        </div>

        <p className="pt-4 text-[12px] text-zinc-500">
          Built with Next.js · Supabase · Upstash Redis · ShadCN UI · globe.gl
        </p>
      </div>
    </main>
  );
}
