import Link from "next/link";
import { Badge } from "@/components/ui/badge";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 w-full border-b border-white/10 bg-black/60 backdrop-blur supports-[backdrop-filter]:bg-black/40">
      <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between px-4">
        <Link
          href="/"
          prefetch
          className="flex items-center gap-2 font-semibold tracking-tight text-zinc-100"
        >
          <span aria-hidden className="text-xl leading-none">◐</span>
          <span>Two-Tile</span>
          <Badge variant="outline" className="ml-2 border-white/15 text-[10px] text-zinc-300">
            daily
          </Badge>
        </Link>
        <nav className="flex items-center gap-4 text-sm text-zinc-400">
          <Link href="/" prefetch className="hover:text-zinc-100">Today</Link>
          <Link href="/history" prefetch className="hover:text-zinc-100">History</Link>
          <Link href="/about" prefetch className="hover:text-zinc-100">About</Link>
        </nav>
      </div>
    </header>
  );
}
