"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Search } from "lucide-react";
import { CURRENCIES, type Currency } from "@/lib/currency";

const CURRENCY_LABELS: Record<string, string> = {
  USD: "US Dollar",
  EUR: "Euro",
  GBP: "British Pound",
  PHP: "Philippine Peso",
  CNY: "Chinese Yuan",
  HKD: "Hong Kong Dollar",
  AED: "UAE Dirham",
  CAD: "Canadian Dollar",
  AUD: "Australian Dollar",
  JPY: "Japanese Yen",
};

export default function CurrencyPicker({ value, onChange }: { value: Currency; onChange: (currency: Currency) => void }) {
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const options = useMemo(
    () =>
      CURRENCIES.map((code) => ({
        value: code,
        label: CURRENCY_LABELS[code] ?? code,
      })),
    []
  );

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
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
  }, [open]);

  const term = filter.trim().toLowerCase();
  const matches = options.filter((option) => `${option.value} ${option.label}`.toLowerCase().includes(term));

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen((current) => !current);
          setFilter("");
        }}
        className="flex h-9 items-center gap-1 rounded-full border border-accent/40 bg-accent/10 px-2.5 text-sm font-bold text-accent transition-colors hover:bg-accent/20"
        aria-label={`Currency: ${value}. Change currency`}
        aria-expanded={open}
      >
        {value}
        <ChevronDown className="h-3.5 w-3.5 opacity-80" aria-hidden="true" />
      </button>

      {open ? (
        <div className="absolute right-0 top-[calc(100%+0.4rem)] z-[60] w-60 rounded-xl border border-line bg-surface-solid p-1.5 shadow-2xl">
          <div className="relative mb-1.5">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" aria-hidden="true" />
            <input
              ref={inputRef}
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
              placeholder="Search currency…"
              className="input w-full py-1.5 text-sm"
              style={{ paddingLeft: "2rem" }}
              aria-label="Search currency"
            />
          </div>
          <div className="max-h-64 overflow-y-auto">
            {matches.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => {
                  onChange(option.value);
                  setOpen(false);
                  setFilter("");
                }}
                className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-sm text-muted hover:bg-panel-soft hover:text-ink"
              >
                <span>
                  <span className="font-bold text-ink">{option.value}</span> · {option.label}
                </span>
                {option.value === value ? <Check className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" /> : null}
              </button>
            ))}
            {matches.length === 0 ? <p className="px-2.5 py-2 text-sm text-muted">No currencies found.</p> : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
