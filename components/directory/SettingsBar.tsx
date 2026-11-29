"use client";

import { Zap, Percent } from "lucide-react";
import { ELECTRICITY_PRESETS } from "@/lib/economics";
import { useMiningSettings } from "@/lib/useMiningSettings";
import { useElectricityRate } from "@/lib/useElectricityRate";
import { useMoney } from "@/lib/useMoney";
import SearchSelect from "./SearchSelect";

export default function SettingsBar({ compact = false, inline = false }: { compact?: boolean; inline?: boolean }) {
  const [settings, update] = useMiningSettings();
  const { currency, value: electricity, setValue: setElectricity } = useElectricityRate();
  const money = useMoney();
  const currencySymbol =
    new Intl.NumberFormat("en-US", { style: "currency", currency })
      .formatToParts(0)
      .find((part) => part.type === "currency")?.value ?? currency;
  const presetValue = ELECTRICITY_PRESETS.some((preset) => Math.abs(settings.electricity - preset.value) < 0.0005)
    ? settings.electricity
    : "";

  const controls = (
    <div className="flex flex-wrap items-center gap-2">
      <label className="flex min-w-0 items-center gap-1.5 rounded-xl border border-line bg-panel-soft px-2.5 py-1.5 sm:gap-2 sm:px-3 sm:py-2">
        <Zap className="h-3.5 w-3.5 shrink-0 text-amber sm:h-4 sm:w-4" aria-hidden="true" />
        <span className="hidden text-sm font-semibold uppercase tracking-[0.1em] text-muted sm:inline">Power</span>
        <span className="text-xs text-muted">{currencySymbol}</span>
        <input
          type="number"
          inputMode="decimal"
          min={0}
          max={1000}
          step={0.005}
          value={electricity}
          onChange={(event) => setElectricity(Number(event.target.value))}
          className="w-12 bg-transparent text-sm font-semibold tabular-nums text-ink outline-none sm:w-16"
          aria-label={`Electricity price in ${currency} per kWh`}
        />
        <span className="text-sm text-muted sm:text-xs">/kWh</span>
      </label>
      <label className="flex items-center gap-1.5 rounded-xl border border-line bg-panel-soft px-2.5 py-1.5 sm:gap-2 sm:px-3 sm:py-2">
        <Percent className="h-3.5 w-3.5 shrink-0 text-aqua sm:h-4 sm:w-4" aria-hidden="true" />
        <span className="hidden text-sm font-semibold uppercase tracking-[0.1em] text-muted sm:inline">Pool fee</span>
        <input
          type="number"
          inputMode="decimal"
          min={0}
          max={10}
          step={0.5}
          value={settings.poolFee}
          onChange={(event) => {
            const value = Number(event.target.value);
            if (Number.isFinite(value) && value >= 0 && value < 100) update({ poolFee: value });
          }}
          className="w-8 bg-transparent text-sm font-semibold tabular-nums text-ink outline-none sm:w-10"
          aria-label="Pool fee in percent"
        />
        <span className="text-xs text-muted">%</span>
      </label>
      <SearchSelect<string>
        value={String(presetValue)}
        options={[
          ...(presetValue === "" ? [{ value: "", label: `Custom · ${money(settings.electricity, 3)}/kWh` }] : []),
          ...ELECTRICITY_PRESETS.map((preset) => ({
            value: String(preset.value),
            label: `${preset.label} · ${money(preset.value, 3)}/kWh`,
          })),
        ]}
        onChange={(value) => {
          if (value === "") return;
          const next = Number(value);
          if (Number.isFinite(next)) update({ electricity: next });
        }}
        label="Electricity preset"
        className={compact || inline ? "w-32 sm:w-36" : "w-full sm:w-48"}
      />
    </div>
  );

  if (inline) return controls;
  return <div className="surface mx-auto flex w-full max-w-[1200px] flex-wrap items-center gap-2 rounded-2xl p-3 sm:p-4">{controls}</div>;
}
