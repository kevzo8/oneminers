import type { Metadata } from "next";
import { notFound } from "next/navigation";
import MinerExplorer from "@/components/directory/MinerExplorer";
import SettingsBar from "@/components/directory/SettingsBar";
import { CoinIcon } from "@/components/directory/CoinIcon";
import { Breadcrumbs, PageShell } from "@/components/directory/ui";
import { allRows, loadDirectory, manufacturersOf } from "@/lib/directory";
import { formatCoins } from "@/lib/economics";
import { getMarket } from "@/lib/market";
import { formatNethash, formatPrice } from "@/lib/format";
import { compactUsd, getCoinMarkets } from "@/lib/coinMarkets";
import CoinConverter from "@/components/directory/CoinConverter";
import PriceHistoryChart, { type PricePoint } from "@/components/directory/PriceHistoryChart";

export const revalidate = 600;

type Params = { params: Promise<{ tag: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { tag } = await params;
  const coin = (await getMarket()).coins.find((entry) => entry.id.toLowerCase() === tag);
  if (!coin) return { title: "Coin not found" };
  return {
    title: `${coin.name} (${coin.tag}) mining: best ASIC miners and profitability`,
    description: `Live ${coin.name} network hashrate, block reward and price, and every ASIC miner that mines ${coin.tag} ranked by profit.`,
  };
}

export default async function CoinPage({ params }: Params) {
  const { tag } = await params;
  const [market, dir, markets] = await Promise.all([getMarket(), loadDirectory(), getCoinMarkets()]);
  const coin = market.coins.find((entry) => entry.id.toLowerCase() === tag);
  if (!coin) notFound();

  const canMine = (m: (typeof dir.miners)[number]) => (m.coins ? m.coins.some((c) => c.coinId === coin.id) : m.algorithm === coin.algorithm);
  const rows = allRows({ ...dir, miners: dir.miners.filter(canMine) }, market);
  const perDay = (86_400 / coin.blockTimeSec) * coin.blockReward;
  const stats = [
    { label: "Price", value: formatPrice(coin.priceUsd) },
    { label: "Network hashrate", value: formatNethash(coin.nethashHs, coin.algorithm) },
    { label: "Block reward", value: `${formatCoins(coin.blockReward)} ${coin.tag}` },
    { label: "Mined per day", value: `${formatCoins(perDay)} ${coin.tag}` },
    { label: "Market cap", value: compactUsd(markets[coin.tag]?.marketCap ?? coin.marketCapUsd ?? null) },
    { label: "24h volume", value: compactUsd(markets[coin.tag]?.volume24h ?? coin.volume24hUsd ?? null) },
    {
      label: "24h change",
      value: markets[coin.tag]?.change24h != null ? `${(markets[coin.tag]?.change24h as number) >= 0 ? "+" : ""}${(markets[coin.tag]?.change24h as number).toFixed(2)}%` : "—",
    },
    {
      label: "7d change",
      value: markets[coin.tag]?.change7d != null ? `${(markets[coin.tag]?.change7d as number) >= 0 ? "+" : ""}${(markets[coin.tag]?.change7d as number).toFixed(2)}%` : "—",
    },
  ];

  const sparkline = markets[coin.tag]?.sparkline ?? [];
  const priceWindow = 7 * 86_400_000;
  const end = Date.now();
  const pricePoints: PricePoint[] = sparkline.length > 1
    ? sparkline.map((priceUsd, index) => ({
        t: end - priceWindow + (index / (sparkline.length - 1)) * priceWindow,
        priceUsd,
      }))
    : coin.history
        .map((point) => ({ t: Date.parse(point.date), priceUsd: point.priceUsd }))
        .filter((point) => Number.isFinite(point.t) && Number.isFinite(point.priceUsd) && point.priceUsd > 0)
        .sort((a, b) => a.t - b.t);

  return (
    <PageShell>
      <div className="mx-auto w-full max-w-7xl space-y-6 px-5 sm:px-8">
        <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Coins", href: "/coins" }, { label: coin.name }]} />
        <div className="flex items-start gap-3">
          <CoinIcon tag={coin.tag} size={44} className="mt-1" />
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">
              {coin.name} <span className="text-gradient">({coin.tag})</span> mining
            </h1>
            <p className="mt-2 text-sm text-muted">
              {coin.algorithm} · {rows.length} ASIC miner{rows.length === 1 ? "" : "s"} can mine {coin.tag}. The table shows each miner&apos;s best coin;
              open a miner to see its {coin.tag} income.
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {stats.map((stat) => (
            <div key={stat.label} className="surface rounded-2xl px-4 py-3">
              <div className="text-lg font-bold tabular-nums text-ink">{stat.value}</div>
              <div className="text-xs uppercase tracking-[0.1em] text-muted">{stat.label}</div>
            </div>
          ))}
        </div>
        <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
          <div className="surface rounded-2xl p-5">
            <div className="text-xs font-semibold uppercase tracking-[0.1em] text-muted">Price history</div>
            <div className="mt-3">
              <PriceHistoryChart points={pricePoints} tag={coin.tag} />
            </div>
          </div>
          <CoinConverter tag={coin.tag} priceUsd={coin.priceUsd} />
        </div>
        <h2 className="text-lg font-bold text-ink">Miners that mine {coin.tag}</h2>
        <SettingsBar />
        <MinerExplorer rows={rows} manufacturers={manufacturersOf({ ...dir, miners: dir.miners.filter(canMine) })} algorithms={[coin.algorithm]} />
      </div>
    </PageShell>
  );
}
