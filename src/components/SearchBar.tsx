"use client";
import { useEffect, useState } from "react";

type Props = {
  value: string;
  onDebouncedChange: (q: string) => void;
  delayMs?: number;
};

export function SearchBar({ value, onDebouncedChange, delayMs = 200 }: Props) {
  const [local, setLocal] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => onDebouncedChange(local.trim()), delayMs);
    return () => clearTimeout(id);
  }, [local, onDebouncedChange, delayMs]);

  return (
    <div className="group relative">
      <span
        aria-hidden
        className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500 transition group-focus-within:text-zinc-300"
      >
        ⌕
      </span>
      <input
        value={local}
        onChange={(e) => setLocal(e.target.value)}
        placeholder="Search every question…"
        spellCheck={false}
        autoComplete="off"
        aria-label="Search past questions"
        className="h-12 w-full rounded-2xl border border-white/[0.08] bg-white/[0.03] pl-11 pr-4 text-[15px] text-zinc-100 placeholder:text-zinc-500 transition focus:border-white/20 focus:bg-white/[0.05] focus:outline-none"
      />
    </div>
  );
}
