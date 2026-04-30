"use client";
import { useState } from "react";
import { HistoryList } from "@/components/HistoryList";
import { SearchBar } from "@/components/SearchBar";

export default function HistoryPage() {
  const [query, setQuery] = useState("");
  return (
    <main className="mx-auto w-full max-w-3xl px-4 pb-16 pt-8">
      <div className="mb-5 space-y-3">
        <h1 className="text-balance text-2xl font-semibold text-zinc-100">
          The world&apos;s answers
        </h1>
        <p className="text-sm text-zinc-400">
          A scrolling history of every question we&apos;ve asked, with full global
          breakdowns. Cursor-paginated; the next page prefetches before you reach
          it.
        </p>
        <SearchBar value={query} onDebouncedChange={setQuery} />
      </div>
      <HistoryList query={query} />
    </main>
  );
}
