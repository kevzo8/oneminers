import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Database } from "lucide-react";
import { Breadcrumbs, PageShell } from "@/components/directory/ui";
import RiskDisclaimer from "@/components/directory/RiskDisclaimer";
import { allRows, loadDirectory } from "@/lib/directory";
import { DEFAULT_SETTINGS, dailyProfit, formatEfficiency, formatHashrate, formatUsd, roiDays } from "@/lib/economics";
import { getMarket } from "@/lib/market";
import { SITE_URL } from "@/lib/site";

export const revalidate = 600;

export const metadata: Metadata = {
  title: "Best ASIC miners by live profitability 2026",
  description: "Compare the most profitable ASIC miners today at your electricity price, with live network data, seller prices and ROI.",
  alternates: { canonical: "/best-asic-miners" },
};

const faqs = [
  {
    q: "Which ASIC miner is most profitable right now?",
    a: "The table ranks miners by estimated daily profit at a default electricity price using live coin prices and network difficulty. Visitors can change the power price and pool fee anywhere on MinerPicks to recalculate the ranking.",
  },
  {
    q: "How is miner profitability calculated?",
    a: "Income is estimated from the coin price, block reward, block time and the miner's share of network hashrate. Electricity cost and pool fees are subtracted. Difficulty and price can change at any time.",
  },
  {
    q: "Where do the prices and offers come from?",
    a: "Seller prices are provided by vendors in the seller portal or by first-party AsicProfit listings. Market price ranges and miner network data come primarily from BackPoW.",
  },
];

export default async function BestAsicMinersPage() {
  const [dir, market] = await Promise.all([loadDirectory(), getMarket()]);
  const rows = allRows(dir, market)
    .filter((row) => row.topCoin && !row.topCoin.caution)
    .map((row) => {
      const profit = dailyProfit(row.topCoin!.usdPerDay, row.powerW, DEFAULT_SETTINGS).profit;
      return { row, profit, roi: row.bestPrice ? roiDays(row.bestPrice, profit) : null };
    })
    .sort((a, b) => b.profit - a.profit)
    .slice(0, 15);

  const updated = new Date(market.updatedAt || Date.now()).toLocaleString("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  });

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faqs.map((faq) => ({
        "@type": "Question",
        name: faq.q,
        acceptedAnswer: { "@type": "Answer", text: faq.a },
      })),
    },
    {
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: "Most profitable ASIC miners",
      url: `${SITE_URL}/best-asic-miners`,
      itemListElement: rows.map(({ row }, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: `${row.manufacturer} ${row.model}`,
        url: `${SITE_URL}/miners/${row.slug}`,
      })),
    },
  ];

  return (
    <PageShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="mx-auto w-full max-w-7xl space-y-8 px-5 sm:px-8">
        <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Best miners" }]} />
        <div className="max-w-3xl">
          <div className="chip text-aqua">Live ranking</div>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-ink sm:text-5xl">
            Best ASIC miners by <span className="text-gradient">live profit.</span>
          </h1>
          <p className="mt-4 text-lg leading-relaxed text-muted">
            A source-backed ranking of miners with clean network data and realistic liquidity. Profit uses live coin prices and network
            difficulty, then subtracts electricity at ${DEFAULT_SETTINGS.electricity.toFixed(3)}/kWh and a {DEFAULT_SETTINGS.poolFee}% pool fee.
            Change those values anywhere on MinerPicks to recalculate every table.
          </p>
          <p className="mt-2 flex items-center gap-2 text-sm text-muted/70">
            <Database className="h-4 w-4 text-aqua" /> Network data updated {updated} UTC · BackPoW primary source
          </p>
        </div>

        <div className="surface overflow-hidden rounded-2xl">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left">
              <thead>
                <tr className="border-b border-line text-sm uppercase tracking-[0.1em] text-muted">
                  <th className="px-4 py-3 font-semibold">Rank</th>
                  <th className="px-4 py-3 font-semibold">Miner</th>
                  <th className="px-4 py-3 text-right font-semibold">Hashrate</th>
                  <th className="px-4 py-3 text-right font-semibold">Power</th>
                  <th className="px-4 py-3 text-right font-semibold">Profit / day</th>
                  <th className="px-4 py-3 text-right font-semibold">Best listed price</th>
                  <th className="px-4 py-3 text-right font-semibold">ROI</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ row, profit, roi }, index) => (
                  <tr key={row.slug} className="border-b border-line/60 last:border-0 hover:bg-panel-soft">
                    <td className="px-4 py-3 text-base font-bold tabular-nums text-muted">{index + 1}</td>
                    <td className="px-4 py-3">
                      <Link href={`/miners/${row.slug}`} className="inline-flex items-center gap-1 text-base font-semibold text-ink hover:text-accent">
                        {row.manufacturer} {row.model} <ArrowUpRight className="h-4 w-4 text-muted" />
                      </Link>
                      <span className="mt-1 block text-sm text-muted">{row.topCoin?.name} · {row.algorithm}</span>
                    </td>
                    <td className="px-4 py-3 text-right text-base tabular-nums text-ink">{formatHashrate(row.hashrate, row.unit)}</td>
                    <td className="px-4 py-3 text-right text-base tabular-nums text-muted">
                      {row.powerW.toLocaleString("en-US")} W
                      <span className="mt-1 block text-sm text-muted/70">{formatEfficiency(row.powerW, row.hashrate, row.unit)}</span>
                    </td>
                    <td className={`px-4 py-3 text-right text-base font-bold tabular-nums ${profit >= 0 ? "text-accent" : "text-red-400"}`}>
                      {formatUsd(profit)}
                    </td>
                    <td className="px-4 py-3 text-right text-base tabular-nums text-ink">{row.bestPrice ? formatUsd(row.bestPrice, 0) : "—"}</td>
                    <td className="px-4 py-3 text-right text-base tabular-nums text-muted">{roi ? `${roi.toLocaleString("en-US")} d` : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {faqs.map((faq) => (
            <div key={faq.q} className="surface rounded-2xl p-5">
              <h2 className="text-lg font-bold text-ink">{faq.q}</h2>
              <p className="mt-2 text-base leading-7 text-muted">{faq.a}</p>
            </div>
          ))}
        </div>
        <RiskDisclaimer />
      </div>
    </PageShell>
  );
}
