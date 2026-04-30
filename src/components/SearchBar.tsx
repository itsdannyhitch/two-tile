"use client";
import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";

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
    <div className="relative">
      <Input
        value={local}
        onChange={(e) => setLocal(e.target.value)}
        placeholder="Search past questions…"
        className="border-white/10 bg-black/40 pl-9 text-zinc-100 placeholder:text-zinc-500"
        spellCheck={false}
        autoComplete="off"
        aria-label="Search past questions"
      />
      <span
        aria-hidden
        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
      >
        ⌕
      </span>
    </div>
  );
}
