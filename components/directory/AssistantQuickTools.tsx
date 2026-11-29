"use client";

import { useMemo, useState } from "react";
import { BookOpen, Calculator, Gauge, Search, Wallet } from "lucide-react";
import { breakEvenElectricity, roiDays } from "@/lib/economics";
import { GLOSSARY } from "@/lib/glossary";

function Field({ label, value, onChange, suffix }: { label: string; value: number; onChange: (value: number) => void; suffix?: string }) {
  return (
    <label className="block">
      <span className="text-xs font-semibold uppercase tracking-[0.1em] text-muted">{label}</span>
      <div className="mt-1 flex items-baseline gap-2">
        <input type="number" min={0} step="any" value={value} onChange={(event) => onChange(Number(event.target.value) || 0)} className="input text-base font-semibold" aria-label={label} />
        {suffix ? <span className="text-sm font-semibold text-muted">{suffix}</span> : null}
      </div>
    </label>
  );
}

export default function AssistantQuickTools() {
  const [income, setIncome] = useState(10);
  const [watts, setWatts] = useState(3500);
  const [poolFee, setPoolFee] = useState(1);
  const [price, setPrice] = useState(2500);
  const [profit, setProfit] = useState(5);
  const [electricity, setElectricity] = useState(2);
  const [query, setQuery] = useState("");

  const breakEven = useMemo(() => breakEvenElectricity(income, watts, poolFee), [income, watts, poolFee]);
  const payback = useMemo(() => roiDays(price, profit), [price, profit]);
  const margin = useMemo(() => {
    const fees = income * (poolFee / 100);
    const net = income - fees - electricity;
    return { fees, net, percent: income > 0 ? (net / income) * 100 : 0 };
  }, [income, poolFee, electricity]);

  const definitions = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return GLOSSARY.slice(0, 6);
    return GLOSSARY.filter((item) => `${item.term} ${item.definition}`.toLowerCase().includes(term)).slice(0, 8);
  }, [query]);

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="surface rounded-2xl p-5">
        <div className="flex items-center gap-2 text-lg font-bold text-ink">
          <Calculator className="h-5 w-5 text-accent" aria-hidden="true" /> Quick calculators
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Field label="Income / day" value={income} onChange={setIncome} suffix="USD" />
          <Field label="Power draw" value={watts} onChange={setWatts} suffix="W" />
          <Field label="Pool fee" value={poolFee} onChange={setPoolFee} suffix="%" />
          <Field label="Miner price" value={price} onChange={setPrice} suffix="USD" />
          <Field label="Profit / day" value={profit} onChange={setProfit} suffix="USD" />
          <Field label="Electricity / day" value={electricity} onChange={setElectricity} suffix="USD" />
        </div>
        <div className="mt-4 grid gap-2 sm:grid-cols-3">
          <div className="rounded-xl border border-line bg-panel-soft p-3">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.1em] text-muted">
              <Gauge className="h-3.5 w-3.5" /> Break-even
            </div>
            <div className="mt-1 text-xl font-bold tabular-nums text-accent">{(breakEven * 100).toFixed(2)}¢/kWh</div>
          </div>
          <div className="rounded-xl border border-line bg-panel-soft p-3">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.1em] text-muted">
              <Wallet className="h-3.5 w-3.5" /> Payback
            </div>
            <div className="mt-1 text-xl font-bold tabular-nums text-accent">{payback ? `${payback.toLocaleString("en-US")} d` : "—"}</div>
          </div>
          <div className="rounded-xl border border-line bg-panel-soft p-3">
            <div className="text-xs font-bold uppercase tracking-[0.1em] text-muted">Margin</div>
            <div className="mt-1 text-xl font-bold tabular-nums text-accent">{margin.percent.toFixed(1)}%</div>
            <div className="text-xs text-muted">{`net ${margin.net.toFixed(2)} · fees ${margin.fees.toFixed(2)}`}</div>
          </div>
        </div>
      </div>

      <div className="surface rounded-2xl p-5">
        <div className="flex items-center gap-2 text-lg font-bold text-ink">
          <BookOpen className="h-5 w-5 text-aqua" aria-hidden="true" /> Glossary lookup
        </div>
        <label className="relative mt-4 block">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search definitions…" className="input" style={{ paddingLeft: "2.25rem" }} aria-label="Search glossary definitions" />
        </label>
        <div className="mt-3 space-y-2">
          {definitions.map((item) => (
            <div key={item.term} className="rounded-xl border border-line bg-panel-soft px-3 py-2.5">
              <div className="text-sm font-bold text-ink">{item.term}</div>
              <p className="mt-1 text-sm leading-relaxed text-muted">{item.definition}</p>
            </div>
          ))}
          {definitions.length === 0 ? <p className="text-sm text-muted">No matching definitions.</p> : null}
        </div>
      </div>
    </div>
  );
}
