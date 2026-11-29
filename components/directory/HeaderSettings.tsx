"use client";

import { Minus, Plus, Zap } from "lucide-react";
import { useMiningSettings } from "@/lib/useMiningSettings";
import { useElectricityRate } from "@/lib/useElectricityRate";
import type { Currency } from "@/lib/currency";
import CurrencyPicker from "./CurrencyPicker";
import ThemeToggle from "./ThemeToggle";

export default function HeaderSettings() {
  const [, update] = useMiningSettings();
  const { currency: activeCurrency, value: electricity, setValue: setElectricity, step } = useElectricityRate();
  const currency = activeCurrency as Currency;
  const currencySymbol =
    new Intl.NumberFormat("en-US", { style: "currency", currency })
      .formatToParts(0)
      .find((part) => part.type === "currency")?.value ?? currency;

  return (
    <div className="flex items-center gap-1.5">
      <CurrencyPicker value={currency} onChange={(next) => update({ currency: next })} />
      <div className="flex items-center rounded-full border border-line bg-panel-soft pl-2.5">
          <Zap className="h-4 w-4 text-amber" aria-hidden="true" />
          <span className="ml-1 text-sm text-muted">{currencySymbol}</span>
        <input
          type="number"
          min={0}
          step={0.005}
          value={electricity}
          onChange={(event) => setElectricity(Number(event.target.value))}
            className="w-14 bg-transparent text-sm font-semibold tabular-nums text-ink outline-none"
          aria-label={`Electricity price in ${currency} per kWh`}
        />
        <span className="text-sm text-muted">/kWh</span>
        <button type="button" onClick={() => step(-0.005)} className="ml-1 grid h-7 w-6 place-items-center text-muted hover:text-ink" aria-label="Lower electricity price">
          <Minus className="h-3 w-3" />
        </button>
        <button type="button" onClick={() => step(0.005)} className="grid h-7 w-6 place-items-center pr-1 text-muted hover:text-ink" aria-label="Raise electricity price">
          <Plus className="h-3 w-3" />
        </button>
      </div>
      <ThemeToggle />
    </div>
  );
}
