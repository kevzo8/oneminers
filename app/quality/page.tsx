import type { Metadata } from "next";
import { AlertTriangle, CheckCircle2, Database, Gauge } from "lucide-react";
import { Breadcrumbs, PageShell } from "@/components/directory/ui";
import { loadDirectory } from "@/lib/directory";
import { getMarket } from "@/lib/market";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "MinerPicks data quality report",
  description: "Data provenance, coverage and known limitations for MinerPicks miner profitability and price data.",
  alternates: { canonical: "/quality" },
};

export default async function QualityPage() {
  const [dir, market] = await Promise.all([loadDirectory(), getMarket()]);
  const withPrice = dir.miners.filter((miner) => miner.priceRange && !miner.priceRange.estimated).length;

  return (
    <PageShell>
      <div className="mx-auto w-full max-w-5xl space-y-8 px-5 sm:px-8">
        <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Quality report" }]} />
        <div className="max-w-3xl">
          <div className="chip text-aqua">Quality report</div>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-ink sm:text-5xl">Data provenance and limits</h1>
          <p className="mt-4 text-lg leading-relaxed text-muted">
            MinerPicks is built around reproducible numbers. This page states what we cover, where data comes from and what we will not
            guess.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="surface rounded-2xl p-5">
            <Database className="h-5 w-5 text-accent" aria-hidden="true" />
            <div className="mt-3 text-3xl font-bold tabular-nums text-ink">{dir.miners.length}</div>
            <div className="text-base text-muted">ASIC models in the catalog</div>
          </div>
          <div className="surface rounded-2xl p-5">
            <Gauge className="h-5 w-5 text-accent" aria-hidden="true" />
            <div className="mt-3 text-3xl font-bold tabular-nums text-ink">{withPrice}</div>
            <div className="text-base text-muted">Models with a real market price range</div>
          </div>
          <div className="surface rounded-2xl p-5">
            <CheckCircle2 className="h-5 w-5 text-accent" aria-hidden="true" />
            <div className="mt-3 text-3xl font-bold tabular-nums text-ink">{market.coins.length}</div>
            <div className="text-base text-muted">Mineable coin networks tracked</div>
          </div>
        </div>

        <div className="surface rounded-2xl p-6">
          <h2 className="text-xl font-bold text-ink">What we do</h2>
          <ul className="mt-3 space-y-2 text-base leading-7 text-muted">
            <li>Use BackPoW as the primary miner and network-data source, with CoinGecko for major coin prices.</li>
            <li>Keep electricity in USD/kWh internally and convert only for display when another currency is selected.</li>
            <li>Hide unknown specs, prices and fees instead of showing zero.</li>
            <li>Label seller-submitted prices and first-party AsicProfit data separately.</li>
          </ul>
        </div>

        <div className="surface rounded-2xl p-6">
          <h2 className="flex items-center gap-2 text-xl font-bold text-ink">
            <AlertTriangle className="h-5 w-5 text-amber" aria-hidden="true" /> Known limitations
          </h2>
          <ul className="mt-3 space-y-2 text-base leading-7 text-muted">
            <li>Profitability is an estimate at today&apos;s difficulty, block reward and coin price; it is not investment advice.</li>
            <li>Manufacturer specs can vary by batch and firmware. We follow manufacturer announcements and show sources where available.</li>
            <li>Some long-tail manufacturers have no reliable logo or published datasheet, so we use generated marks or omit values.</li>
            <li>Seller prices and stock can change without notice; confirm the final price on the seller&apos;s site.</li>
          </ul>
        </div>
      </div>
    </PageShell>
  );
}
