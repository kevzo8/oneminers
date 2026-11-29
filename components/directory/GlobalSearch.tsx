"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Search } from "lucide-react";

type SearchResult = { type: string; label: string; detail: string; href: string };

export default function GlobalSearch({ className = "" }: { className?: string }) {
  const router = useRouter();
  const rootRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const term = query.trim();
    if (term.length < 2) {
      setResults([]);
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const response = await fetch(`/api/search?q=${encodeURIComponent(term)}`, { signal: controller.signal });
        const data = (await response.json()) as { results?: SearchResult[] };
        setResults(data.results ?? []);
        setOpen(true);
      } catch {
        if (!controller.signal.aborted) setResults([]);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 180);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  useEffect(() => {
    function onPointer(event: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <form
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          if (results[0]) {
            router.push(results[0].href);
            setOpen(false);
            setQuery("");
          }
        }}
        className="flex w-full items-center gap-2 rounded-full border border-line bg-panel-soft px-3 py-1.5"
      >
        <Search className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onFocus={() => query.length >= 2 && setOpen(true)}
          placeholder="Search miners, coins, vendors, hosting…"
          aria-label="Search MinerPicks"
          className="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-muted"
        />
        {loading ? <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-accent" aria-hidden="true" /> : null}
      </form>

      {open && query.trim().length >= 2 ? (
        <div className="absolute left-0 right-0 top-[calc(100%+0.4rem)] z-50 max-h-[60vh] overflow-y-auto rounded-xl border border-line bg-surface-solid p-1.5 shadow-2xl">
          {results.length ? (
            results.map((result) => (
              <Link
                key={`${result.type}:${result.href}:${result.label}`}
                href={result.href}
                onClick={() => {
                  setOpen(false);
                  setQuery("");
                }}
                className="flex items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-sm text-muted hover:bg-panel-soft hover:text-ink"
              >
                <span className="min-w-0">
                  <span className="block truncate font-semibold text-ink">{result.label}</span>
                  <span className="block truncate text-xs text-muted">{result.detail}</span>
                </span>
                <span className="shrink-0 rounded-full border border-line bg-panel-soft px-2 py-0.5 text-xs font-bold uppercase tracking-[0.1em] text-muted">
                  {result.type}
                </span>
              </Link>
            ))
          ) : (
            <p className="px-2.5 py-3 text-sm text-muted">No results. Try an S21, Kaspa, OneMiners or Norway.</p>
          )}
        </div>
      ) : null}
    </div>
  );
}
