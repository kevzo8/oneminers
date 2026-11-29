"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import type { Term } from "@/lib/glossary";

const LETTERS = ["#", ..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];

function letterOf(term: string) {
  const first = term[0].toUpperCase();
  return /[A-Z]/.test(first) ? first : "#";
}

export default function Glossary({ terms }: { terms: Term[] }) {
  const [letter, setLetter] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const present = useMemo(() => new Set(terms.map((t) => letterOf(t.term))), [terms]);
  const visible = terms
    .filter((t) => !letter || letterOf(t.term) === letter)
    .filter((t) => !query || `${t.term} ${t.definition}`.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => a.term.localeCompare(b.term));

  return (
    <div className="space-y-4">
      <div className="surface space-y-3 rounded-2xl p-4">
        <label className="relative block sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search terms…" className="input text-base" style={{ paddingLeft: "2.25rem" }} aria-label="Search glossary" />
        </label>
        <div className="flex flex-wrap gap-1">
          <button type="button" onClick={() => setLetter(null)} className={`rounded-lg px-3 py-2 text-sm font-semibold ${letter === null ? "bg-aqua/15 text-aqua" : "text-muted hover:text-ink"}`}>
            All
          </button>
          {LETTERS.map((value) => (
            <button
              key={value}
              type="button"
              disabled={!present.has(value)}
              onClick={() => setLetter(value)}
              className={`h-9 w-9 rounded-lg py-2 text-sm font-semibold disabled:opacity-25 ${letter === value ? "bg-aqua/15 text-aqua" : "text-muted hover:text-ink"}`}
            >
              {value}
            </button>
          ))}
        </div>
      </div>
      <dl className="grid gap-4 md:grid-cols-2">
        {visible.map((t) => (
          <div key={t.term} id={t.term.toLowerCase().replace(/[^a-z0-9]+/g, "-")} className="surface rounded-2xl p-5 sm:p-6">
            <dt className="text-lg font-bold text-ink">{t.term}</dt>
            <dd className="mt-2 text-base leading-7 text-muted">{t.definition}</dd>
          </div>
        ))}
      </dl>
      {visible.length === 0 ? <p className="py-10 text-center text-base text-muted">No terms match.</p> : null}
    </div>
  );
}
