"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight } from "lucide-react";
import { CoinChip } from "./MinerExplorer";
import Sparkline from "./Sparkline";
import type { CoinMarket } from "@/lib/coinMarkets";
import { formatCoins } from "@/lib/economics";
import { formatNethash, formatPrice } from "@/lib/format";
import type { MarketCoin } from "@/lib/market";

type SortKey = "coin" | "algorithm" | "price" | "change" | "marketCap" | "nethash" | "reward" | "blockTime" | "mined" | "miners";
type Sort = { key: SortKey; dir: "asc" | "desc" };

const PAGE_SIZE = 20;
const TEXT_SORT_KEYS: SortKey[] = ["coin", "algorithm"];

function SortHeader({
  label,
  sortKey,
  sort,
  onSort,
  align = "left",
}: {
  label: string;
  sortKey: SortKey;
  sort: Sort;
  onSort: (key: SortKey) => void;
  align?: "left" | "right";
}) {
  const active = sort.key === sortKey;
  const Icon = active ? (sort.dir === "asc" ? ArrowUp : ArrowDown) : ArrowUpDown;
  return (
    <th
      className={`px-4 py-3 font-semibold ${align === "right" ? "text-right" : "text-left"}`}
      aria-sort={active ? (sort.dir === "asc" ? "ascending" : "descending") : undefined}
    >
      <button
        type="button"
        onClick={() => onSort(sortKey)}
        className={`flex w-full items-center gap-1 uppercase tracking-[0.1em] transition-colors hover:text-ink ${
          align === "right" ? "justify-end" : "justify-start"
        } ${active ? "text-ink" : ""}`}
      >
        {label}
        <Icon className={`h-3 w-3 shrink-0 ${active ? "text-accent" : "opacity-40"}`} aria-hidden="true" />
      </button>
    </th>
  );
}

function compareNullable(a: number | null | undefined, b: number | null | undefined, direction: number) {
  const av = a ?? Number.NEGATIVE_INFINITY;
  const bv = b ?? Number.NEGATIVE_INFINITY;
  if (av === bv) return 0;
  if (av === Number.NEGATIVE_INFINITY) return 1;
  if (bv === Number.NEGATIVE_INFINITY) return -1;
  return (av - bv) * direction;
}

function compactUsd(value: number | null | undefined) {
  if (value == null || !Number.isFinite(value)) return "—";
  if (value >= 1e12) return `$${(value / 1e12).toFixed(2)}T`;
  if (value >= 1e9) return `$${(value / 1e9).toFixed(2)}B`;
  if (value >= 1e6) return `$${(value / 1e6).toFixed(2)}M`;
  if (value >= 1e3) return `$${(value / 1e3).toFixed(1)}K`;
  return `$${Math.round(value).toLocaleString("en-US")}`;
}

export default function CoinsTable({
  coins,
  minerCounts,
  markets,
}: {
  coins: MarketCoin[];
  minerCounts: Record<string, number>;
  markets: Record<string, CoinMarket>;
}) {
  const [sort, setSort] = useState<Sort>({ key: "mined", dir: "desc" });
  const [page, setPage] = useState(1);

  function toggleSort(key: SortKey) {
    setPage(1);
    setSort((current) =>
      current.key === key
        ? { key, dir: current.dir === "asc" ? "desc" : "asc" }
        : { key, dir: TEXT_SORT_KEYS.includes(key) ? "asc" : "desc" }
    );
  }

  const rows = useMemo(() => {
    const unique = Array.from(new Map(coins.map((coin) => [coin.id, coin])).values());
    const mapped = unique.map((coin) => {
      const perDay = (86_400 / coin.blockTimeSec) * coin.blockReward;
      return {
        id: coin.id,
        coin,
        perDay,
        minedUsd: perDay * coin.priceUsd,
        change: markets[coin.tag]?.change24h ?? null,
        marketCap: markets[coin.tag]?.marketCap ?? coin.marketCapUsd ?? null,
        miners: minerCounts[coin.id] ?? 0,
      };
    });
    const direction = sort.dir === "asc" ? 1 : -1;
    return mapped.sort((a, b) => {
      let result = 0;
      switch (sort.key) {
        case "coin":
          result = a.coin.name.localeCompare(b.coin.name) * direction || a.coin.tag.localeCompare(b.coin.tag) * direction;
          break;
        case "algorithm":
          result = a.coin.algorithm.localeCompare(b.coin.algorithm) * direction;
          break;
        case "price":
          result = (a.coin.priceUsd - b.coin.priceUsd) * direction;
          break;
        case "change":
          result = compareNullable(a.change, b.change, direction);
          break;
        case "marketCap":
          result = compareNullable(a.marketCap, b.marketCap, direction);
          break;
        case "nethash":
          result = (a.coin.nethashHs - b.coin.nethashHs) * direction;
          break;
        case "reward":
          result = (a.coin.blockReward - b.coin.blockReward) * direction;
          break;
        case "blockTime":
          result = (a.coin.blockTimeSec - b.coin.blockTimeSec) * direction;
          break;
        case "miners":
          result = (a.miners - b.miners) * direction;
          break;
        default:
          result = (a.minedUsd - b.minedUsd) * direction;
      }
      return result || a.id.localeCompare(b.id);
    });
  }, [coins, minerCounts, markets, sort]);

  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageRows = rows.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  return (
    <div className="surface rounded-2xl">
      <div className="overflow-x-auto">
      <table className="w-full min-w-[1100px] text-left">
        <thead>
          <tr className="border-b border-line text-sm uppercase tracking-[0.1em] text-muted">
            <SortHeader label="Coin" sortKey="coin" sort={sort} onSort={toggleSort} />
            <SortHeader label="Algorithm" sortKey="algorithm" sort={sort} onSort={toggleSort} />
            <SortHeader label="Price" sortKey="price" sort={sort} onSort={toggleSort} align="right" />
            <SortHeader label="24h" sortKey="change" sort={sort} onSort={toggleSort} align="right" />
            <SortHeader label="Market cap" sortKey="marketCap" sort={sort} onSort={toggleSort} align="right" />
            <th className="px-4 py-3 font-semibold">7 days</th>
            <SortHeader label="Network hashrate" sortKey="nethash" sort={sort} onSort={toggleSort} align="right" />
            <SortHeader label="Block reward" sortKey="reward" sort={sort} onSort={toggleSort} align="right" />
            <SortHeader label="Block time" sortKey="blockTime" sort={sort} onSort={toggleSort} align="right" />
            <SortHeader label="Mined / day" sortKey="mined" sort={sort} onSort={toggleSort} align="right" />
            <SortHeader label="Miners" sortKey="miners" sort={sort} onSort={toggleSort} align="right" />
          </tr>
        </thead>
        <tbody>
          {pageRows.map(({ id, coin, perDay, minedUsd, change, marketCap, miners }) => (
            <tr key={id} className="border-b border-line/60 last:border-0 hover:bg-panel-soft">
              <td className="px-4 py-3">
                <Link href={`/coins/${coin.id.toLowerCase()}`} className="flex items-center gap-2">
                  <CoinChip tag={coin.tag} />
                  <span className="text-sm font-semibold text-ink hover:text-accent">{coin.name}</span>
                </Link>
              </td>
              <td className="px-4 py-3 text-sm text-muted">{coin.algorithm}</td>
              <td className="px-4 py-3 text-right text-sm tabular-nums text-ink">{formatPrice(coin.priceUsd)}</td>
              <td className={`px-4 py-3 text-right text-sm font-semibold tabular-nums ${(change ?? 0) >= 0 ? "text-accent" : "text-red-400"}`}>
                {change != null ? `${change >= 0 ? "+" : ""}${change.toFixed(2)}%` : "—"}
              </td>
              <td className="px-4 py-3 text-right text-sm tabular-nums text-muted">{compactUsd(marketCap)}</td>
              <td className="px-4 py-3">
                <Sparkline values={markets[coin.tag]?.sparkline ?? coin.history.slice(-7).map((point) => point.priceUsd)} />
              </td>
              <td className="px-4 py-3 text-right text-sm tabular-nums text-muted">{formatNethash(coin.nethashHs, coin.algorithm)}</td>
              <td className="px-4 py-3 text-right text-sm tabular-nums text-muted">
                {formatCoins(coin.blockReward)} {coin.tag}
              </td>
              <td className="px-4 py-3 text-right text-sm tabular-nums text-muted">
                {coin.blockTimeSec >= 60 ? `${(coin.blockTimeSec / 60).toFixed(1)} min` : `${coin.blockTimeSec.toFixed(coin.blockTimeSec < 1 ? 2 : 0)} s`}
              </td>
              <td className="px-4 py-3 text-right text-sm tabular-nums text-ink">
                {formatCoins(perDay)} {coin.tag}
                <span className="block text-sm text-muted">${Math.round(minedUsd).toLocaleString("en-US")}</span>
              </td>
              <td className="px-4 py-3 text-right text-sm tabular-nums text-ink">{miners}</td>
            </tr>
          ))}
          {pageRows.length === 0 ? (
            <tr>
              <td colSpan={11} className="px-4 py-10 text-center text-base text-muted">
                No coins match this view.
              </td>
            </tr>
          ) : null}
        </tbody>
      </table>
      </div>
      {rows.length > PAGE_SIZE ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3">
          <span className="text-sm text-muted">
            Showing {(currentPage - 1) * PAGE_SIZE + 1}–{Math.min(currentPage * PAGE_SIZE, rows.length)} of {rows.length} coins
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPage((value) => Math.max(1, value - 1))}
              disabled={currentPage === 1}
              className="btn-ghost px-3 py-1.5 text-sm disabled:opacity-40"
              aria-label="Previous page"
            >
              <ChevronLeft className="h-4 w-4" /> Previous
            </button>
            <span className="text-sm font-semibold tabular-nums text-ink">
              {currentPage}/{totalPages}
            </span>
            <button
              type="button"
              onClick={() => setPage((value) => Math.min(totalPages, value + 1))}
              disabled={currentPage === totalPages}
              className="btn-ghost px-3 py-1.5 text-sm disabled:opacity-40"
              aria-label="Next page"
            >
              Next <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
