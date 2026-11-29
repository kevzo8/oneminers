import type { Metadata } from "next";
import ProfitCalculator, { type CalculatorMiner } from "@/components/ProfitCalculator";
import { Breadcrumbs, PageShell } from "@/components/directory/ui";
import { DEFAULT_SETTINGS, dailyProfit, formatHashrate } from "@/lib/economics";
import { loadDirectory, revenuesFor } from "@/lib/directory";
import { getMarket } from "@/lib/market";

export const revalidate = 600;

export const metadata: Metadata = {
  title: "ASIC profitability calculator",
  description: "Model ASIC miner earnings with live network data, your hash rate, power draw, electricity cost, pool fee and quantity.",
  alternates: { canonical: "/tools/calculator" },
};

export default async function CalculatorPage() {
  const [dir, market] = await Promise.all([loadDirectory(), getMarket()]);
  const miners: CalculatorMiner[] = dir.miners
    .map((miner) => {
      const top = revenuesFor(miner, market)[0];
      return {
        slug: miner.slug,
        label: `${miner.manufacturer} ${miner.model} · ${formatHashrate(miner.hashrate, miner.unit)}`,
        hashrate: miner.hashrate,
        unit: miner.unit,
        powerW: miner.powerW,
        incomeUsd: top?.usdPerDay ?? 0,
        coin: top?.tag ?? "",
      };
    })
    .sort((a, b) => dailyProfit(b.incomeUsd, b.powerW, DEFAULT_SETTINGS).profit - dailyProfit(a.incomeUsd, a.powerW, DEFAULT_SETTINGS).profit);

  return (
    <PageShell>
      <div className="mx-auto w-full max-w-7xl px-5 sm:px-8">
        <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Tools", href: "/tools" }, { label: "Calculator" }]} />
        <ProfitCalculator miners={miners} />
      </div>
    </PageShell>
  );
}
