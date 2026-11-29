"use client";

import { useCallback } from "react";
import { useFxRates } from "./useMoney";
import { useMiningSettings } from "./useMiningSettings";

export function useElectricityRate() {
  const [settings, update] = useMiningSettings();
  const rates = useFxRates();
  const currency = settings.currency ?? "USD";
  const rate = rates[currency] ?? 1;

  const setValue = useCallback(
    (next: number) => {
      if (!Number.isFinite(next) || next < 0 || !rate) return;
      update({ electricity: next / rate });
    },
    [rate, update]
  );

  const step = useCallback(
    (delta: number) => {
      const current = settings.electricity * rate;
      setValue(Math.max(0, Math.round((current + delta) * 1000) / 1000));
    },
    [rate, settings.electricity, setValue]
  );

  return {
    currency,
    rate,
    value: Math.round(settings.electricity * rate * 1000) / 1000,
    setValue,
    step,
  };
}
