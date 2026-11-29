"use client";

/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, ArrowUpRight } from "lucide-react";
import type { MinerModel, Offer } from "@/lib/catalog";
import { formatHashrate, formatUsd } from "@/lib/economics";
import { MakerMark } from "./MakerMark";
import { countryName, Flag } from "./ui";

type Listing = { offer: Offer; miner: MinerModel; imageUrl?: string };
type SortKey = "miner" | "algorithm" | "condition" | "availability" | "location" | "price";

export default function VendorListingsTable({ listings }: { listings: Listing[] }) {
  const [sort, setSort] = useState<{ key: SortKey; dir: "asc" | "desc" }>({ key: "price", dir: "asc" });

  const rows = useMemo(() => {
    const direction = sort.dir === "asc" ? 1 : -1;
    return [...listings].sort((a, b) => {
      if (sort.key === "miner") return `${a.miner.manufacturer} ${a.miner.model}`.localeCompare(`${b.miner.manufacturer} ${b.miner.model}`) * direction;
      if (sort.key === "algorithm") return a.miner.algorithm.localeCompare(b.miner.algorithm) * direction;
      if (sort.key === "condition") return a.offer.condition.localeCompare(b.offer.condition) * direction;
      if (sort.key === "availability") return a.offer.availability.localeCompare(b.offer.availability) * direction;
      if (sort.key === "location") return countryName(a.offer.shipsFrom).localeCompare(countryName(b.offer.shipsFrom)) * direction;
      return (a.offer.price + a.offer.shipping - b.offer.price - b.offer.shipping) * direction;
    });
  }, [listings, sort]);

  function sortBy(key: SortKey) {
    setSort((current) => ({ key, dir: current.key === key && current.dir === "asc" ? "desc" : "asc" }));
  }

  function header(label: string, key: SortKey, align: "left" | "right" = "left") {
    const Icon = sort.key === key ? (sort.dir === "asc" ? ArrowUp : ArrowDown) : ArrowUpDown;
    return (
      <th className={`px-4 py-3 font-semibold ${align === "right" ? "text-right" : "text-left"}`}>
        <button
          type="button"
          onClick={() => sortBy(key)}
          className={`inline-flex items-center gap-1 text-sm uppercase tracking-[0.1em] hover:text-ink ${align === "right" ? "justify-end" : ""} ${sort.key === key ? "text-ink" : ""}`}
        >
          {label}
          <Icon className={`h-4 w-4 ${sort.key === key ? "text-accent" : "opacity-40"}`} aria-hidden="true" />
        </button>
      </th>
    );
  }

  return (
    <div className="surface overflow-hidden rounded-2xl">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[860px] text-left">
          <thead>
            <tr className="border-b border-line text-muted">
              {header("Miner", "miner")}
              {header("Algorithm", "algorithm")}
              <th className="px-4 py-3 text-left text-sm font-semibold">Coin</th>
              {header("Condition", "condition")}
              {header("Availability", "availability")}
              {header("Ships from", "location")}
              {header("Price", "price", "right")}
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {rows.map(({ offer, miner, imageUrl }) => (
              <tr key={offer.id} className="border-b border-line/60 last:border-0 hover:bg-panel-soft">
                <td className="px-4 py-3">
                  <Link href={`/miners/${miner.slug}`} className="flex items-center gap-3">
                    {imageUrl ? (
                      <span className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-xl border border-line bg-white/[0.95]">
                        <img src={imageUrl} alt="" className="h-full w-full object-contain p-1" loading="lazy" />
                      </span>
                    ) : (
                      <MakerMark manufacturer={miner.manufacturer} size="sm" />
                    )}
                    <span>
                      <span className="block text-base font-semibold text-ink hover:text-accent">{miner.model}</span>
                      <span className="block text-sm text-muted">
                        {miner.manufacturer} · {formatHashrate(miner.hashrate, miner.unit)}
                      </span>
                    </span>
                  </Link>
                </td>
                <td className="px-4 py-3 text-sm text-muted">{miner.algorithm}</td>
                <td className="px-4 py-3 text-sm text-muted">{(miner.coins ?? []).slice(0, 2).map((coin) => coin.coinId).join(", ") || "—"}</td>
                <td className="px-4 py-3 text-sm text-muted">{offer.condition}</td>
                <td className={`px-4 py-3 text-sm font-semibold ${offer.availability === "In stock" ? "text-accent" : offer.availability === "Pre-order" ? "text-amber" : "text-muted"}`}>
                  {offer.availability}
                </td>
                <td className="px-4 py-3"><Flag code={offer.shipsFrom} label={countryName(offer.shipsFrom)} /></td>
                <td className="px-4 py-3 text-right text-base font-bold tabular-nums text-ink">{formatUsd(offer.price + offer.shipping, 0)}</td>
                <td className="px-4 py-3 text-right">
                  <Link href={`/miners/${miner.slug}#offers`} className="inline-flex items-center gap-1 text-sm font-semibold text-aqua hover:text-accent">
                    Compare <ArrowUpRight className="h-4 w-4" />
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
