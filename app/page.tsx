import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Calculator } from "lucide-react";
import AiDesk, { type AiExample } from "@/components/AiDesk";
import Hero from "@/components/Hero";
import HostingTeaser from "@/components/HostingTeaser";
import HowItWorks from "@/components/HowItWorks";
import LeadForm from "@/components/LeadForm";
import LiveNetwork from "@/components/LiveNetwork";
import MarketPulse from "@/components/MarketPulse";
import type { CalculatorMiner } from "@/components/ProfitCalculator";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";
import Ticker from "@/components/Ticker";
import MinerExplorer from "@/components/directory/MinerExplorer";
import { algorithmsOf, allRows, loadDirectory, manufacturersOf, revenuesFor } from "@/lib/directory";
import { DEFAULT_SETTINGS, dailyProfit, formatHashrate, formatUsd } from "@/lib/economics";
import { HOSTING_SITES, LOWEST_HOSTING_RATE } from "@/lib/hosting";
import { getMarket } from "@/lib/market";
import { BRAND } from "@/lib/brand";

export const revalidate = 600;

export const metadata: Metadata = {
  title: `Pick the Best ASIC Miner | ${BRAND.name}`,
  description: BRAND.description,
  alternates: { canonical: "/" },
  openGraph: {
    title: `${BRAND.name}: ${BRAND.tagline}`,
    description: BRAND.description,
    url: "/",
  },
};

const HOME_RATE = 0.22;

export default async function HomePage() {
  const [dir, market] = await Promise.all([loadDirectory(), getMarket()]);

  const calculatorMiners: CalculatorMiner[] = dir.miners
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

  // A real example for the assistant section, built from today's numbers.
  const best = calculatorMiners
    .filter((miner) => dir.miners.find((m) => m.slug === miner.slug)?.category === "Industrial")
    .map((miner) => ({ miner, hosted: dailyProfit(miner.incomeUsd, miner.powerW, { ...DEFAULT_SETTINGS, electricity: LOWEST_HOSTING_RATE }).profit }))
    .sort((a, b) => b.hosted - a.hosted)[0];
  const cheapest = HOSTING_SITES.find((site) => site.rate === LOWEST_HOSTING_RATE);
  const atHome = best ? dailyProfit(best.miner.incomeUsd, best.miner.powerW, { ...DEFAULT_SETTINGS, electricity: HOME_RATE }).profit : 0;
  const example: AiExample = best
    ? {
        question: "Which miner makes the most if I host it?",
        answer: `Right now it's the ${best.miner.label.split(" · ")[0]}: about ${formatUsd(best.miner.incomeUsd)}/day in ${best.miner.coin}, or ${formatUsd(
          best.hosted
        )}/day profit hosted in ${cheapest?.name ?? "our lowest-cost site"} at ${(LOWEST_HOSTING_RATE * 100).toFixed(1)}¢/kWh.`,
        followUp: "And if I run it at home in the Philippines?",
        followUpAnswer: `At about ${HOME_RATE * 100}¢/kWh it would ${atHome >= 0 ? `make ${formatUsd(atHome)}/day` : `lose ${formatUsd(-atHome)}/day`}. Hosting is ${formatUsd(
          best.hosted - atHome
        )}/day better.`,
      }
    : { question: "", answer: "", followUp: "", followUpAnswer: "" };

  return (
    <div className="relative overflow-x-clip">
      <SiteHeader />
      <main>
        <Hero />
        <section id="miners" className="relative scroll-mt-20 py-4">
          <div className="mx-auto w-full max-w-7xl space-y-3 px-5 sm:px-8">
            <MinerExplorer rows={allRows(dir, market)} manufacturers={manufacturersOf(dir)} algorithms={algorithmsOf(dir)} />
          </div>
        </section>
        <MarketPulse />
        <Ticker />
        <div className="py-6">
          <LiveNetwork />
        </div>
        <HostingTeaser />
        <HowItWorks />
        {best ? <AiDesk example={example} /> : null}
        <section className="px-5 pb-4 sm:px-8">
          <div className="surface mx-auto flex max-w-7xl flex-col gap-4 rounded-2xl p-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-2 text-sm font-bold uppercase tracking-[0.12em] text-accent">
                <Calculator className="h-4 w-4" /> Profitability calculator
              </div>
              <h2 className="mt-2 text-2xl font-bold text-ink">Run the numbers for your setup.</h2>
              <p className="mt-1 max-w-2xl text-base leading-relaxed text-muted">
                Adjust hashrate, power, electricity, pool fee and quantity from any miner&apos;s live earnings.
              </p>
            </div>
            <Link href="/tools/calculator" className="btn-primary shrink-0 px-5 py-3 text-sm">
              Open calculator <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
        <LeadForm />
      </main>
      <SiteFooter />
    </div>
  );
}
