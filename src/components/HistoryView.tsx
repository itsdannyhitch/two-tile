"use client";
import { useState } from "react";
import { HistoryList } from "@/components/HistoryList";
import { SearchBar } from "@/components/SearchBar";

export function HistoryView() {
  const [query, setQuery] = useState("");
  return (
    <>
      <div className="mb-6">
        <SearchBar value={query} onDebouncedChange={setQuery} />
      </div>
      <HistoryList query={query} />
    </>
  );
}
