"use client";

/* eslint-disable @next/next/no-img-element */
import { useMoney } from "@/lib/useMoney";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, ArrowUpRight, Clock, Info, Star } from "lucide-react";
import { dailyProfit, roiDays, type HashUnit } from "@/lib/economics";
import { useMiningSettings } from "@/lib/useMiningSettings";
import type { Offer, Vendor } from "@/lib/catalog";
import SearchSelect from "./SearchSelect";
import { countryName, Flag, TierBadge, VerifiedBadge } from "./ui";

export type OfferRow = Offer & {
  imageUrl?: string;
  vendor: Pick<Vendor, "slug" | "name" | "tier" | "verified" | "partner" | "replyMinutes" | "rating" | "reviews" | "website" | "sample">;
};

type OfferSortKey = "shipsFrom" | "condition" | "price" | "perUnit" | "roi";

const TIER_ORDER = { Gold: 0, Silver: 1, Bronze: 2, Free: 3 } as const;

function updatedLabel(updatedAt: number) {
  const days = Math.floor((Date.now() - updatedAt) / 86_400_000);
  return days <= 0 ? "today" : days === 1 ? "yesterday" : `${days}d ago`;
}

function shopHref(row: OfferRow) {
  if (!row.vendor.sample && row.vendor.website.startsWith("http")) {
    return `${row.vendor.website}?ref=miner-directory`;
  }
  return `/vendors/${row.vendor.slug}`;
}

export default function OffersTable({
  offers,
  hashrate,
  unit,
  powerW,
  revenueUsd,
}: {
  offers: OfferRow[];
  hashrate: number;
  unit: HashUnit;
  powerW: number;
  revenueUsd: number;
}) {
  const [settings] = useMiningSettings();
  const money = useMoney();
  const [mode, setMode] = useState<"price" | "recommended">("price");
  const [onlyInStock, setOnlyInStock] = useState(false);
  const [condition, setCondition] = useState<"All" | "New" | "Refurbished">("All");
  const [country, setCountry] = useState("All");
  const [sort, setSort] = useState<{ key: OfferSortKey; dir: "asc" | "desc" }>({ key: "price", dir: "asc" });
  const countries = useMemo(() => Array.from(new Set(offers.map((offer) => offer.shipsFrom))).sort(), [offers]);
  const profit = dailyProfit(revenueUsd, powerW, settings).profit;

  const rows = useMemo(() => {
    const list = offers.filter(
      (offer) =>
        (!onlyInStock || offer.availability === "In stock") &&
        (condition === "All" || offer.condition === condition) &&
        (country === "All" || offer.shipsFrom === country)
    );
    const direction = sort.dir === "asc" ? 1 : -1;
    return [...list].sort((a, b) => {
      const totalA = a.price + a.shipping;
      const totalB = b.price + b.shipping;
      const roiA = roiDays(totalA, profit) ?? Number.POSITIVE_INFINITY;
      const roiB = roiDays(totalB, profit) ?? Number.POSITIVE_INFINITY;
      if (sort.key === "shipsFrom") return countryName(a.shipsFrom).localeCompare(countryName(b.shipsFrom)) * direction;
      if (sort.key === "condition") return a.condition.localeCompare(b.condition) * direction;
      if (sort.key === "perUnit") return (totalA / hashrate - totalB / hashrate) * direction;
      if (sort.key === "roi") return (roiA - roiB) * direction;
      if (mode === "recommended") {
        return TIER_ORDER[a.vendor.tier] - TIER_ORDER[b.vendor.tier] || (totalA - totalB) * direction;
      }
      const stockA = a.availability === "Out of stock" ? 1 : 0;
      const stockB = b.availability === "Out of stock" ? 1 : 0;
      return stockA - stockB || (totalA - totalB) * direction;
    });
  }, [offers, mode, onlyInStock, condition, country, sort, hashrate, profit]);

  function sortBy(key: OfferSortKey) {
    setSort((current) => ({ key, dir: current.key === key && current.dir === "asc" ? "desc" : "asc" }));
  }

  function header(label: string, key: OfferSortKey, align: "left" | "right" = "right") {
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

  const perUnitLabel = unit.replace("/s", "");

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-full border border-line bg-panel-soft p-1">
          {(["price", "recommended"] as const).map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setMode(value)}
              className={`rounded-full px-3 py-1 text-sm font-semibold transition-colors ${
                mode === value ? "bg-white/10 text-ink" : "text-muted hover:text-ink"
              }`}
            >
              {value === "price" ? "Best price" : "Recommended"}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-3">
        <SearchSelect
          value={condition}
          options={[
            { value: "All", label: "New and refurbished" },
            { value: "New", label: "New only" },
            { value: "Refurbished", label: "Refurbished only" },
          ]}
          onChange={(value) => setCondition(value as typeof condition)}
          label="Condition"
          className="w-44"
        />
        <SearchSelect
          value={country}
          options={[
            { value: "All", label: "Ships from anywhere" },
            ...countries.map((code) => ({ value: code, label: `Ships from ${countryName(code)}` })),
          ]}
          onChange={setCountry}
          label="Ships from"
          className="w-40"
        />
        <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-muted">
          <input
            type="checkbox"
            checked={onlyInStock}
            onChange={(event) => setOnlyInStock(event.target.checked)}
            className="h-3.5 w-3.5 accent-[#b9ff66]"
          />
          In stock only
        </label>
        </div>
      </div>

      <div className="surface overflow-hidden rounded-2xl">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-left">
            <thead>
              <tr className="border-b border-line text-muted">
                <th className="px-4 py-3 text-left text-sm font-semibold">Vendor</th>
                {header("Ships from", "shipsFrom", "left")}
                {header("Condition", "condition", "left")}
                <th className="px-4 py-3 text-left text-sm font-semibold">Availability</th>
                {header("Total price", "price")}
                {header(`$${perUnitLabel}`, "perUnit")}
                {header("ROI", "roi")}
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const total = row.price + row.shipping;
                const roi = roiDays(total, profit);
                return (
                  <tr key={row.id} className="border-b border-line/60 last:border-0 hover:bg-panel-soft">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Link href={`/vendors/${row.vendor.slug}`} className="text-sm font-semibold text-ink hover:text-accent">
                          {row.vendor.name}
                        </Link>
                        <TierBadge tier={row.vendor.tier} />
                        {row.vendor.sample ? <span className="rounded-full border border-line bg-panel-soft px-2 py-0.5 text-sm font-bold uppercase tracking-[0.12em] text-muted">Sample</span> : null}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted">
                        <VerifiedBadge verified={row.vendor.verified} partner={row.vendor.partner} />
                        {row.vendor.reviews > 0 ? (
                          <span className="inline-flex items-center gap-0.5">
                            <Star className="h-3 w-3 fill-amber text-amber" />
                            {row.vendor.rating.toFixed(1)} ({row.vendor.reviews})
                          </span>
                        ) : null}
                        {row.vendor.replyMinutes > 0 ? (
                          <span className="inline-flex items-center gap-0.5">
                            <Clock className="h-3 w-3" />
                            replies ~{row.vendor.replyMinutes}m
                          </span>
                        ) : null}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Flag code={row.shipsFrom} label={countryName(row.shipsFrom)} />
                    </td>
                    <td className="px-4 py-3 text-sm text-muted">
                      {row.condition}
                      <span className="block text-sm text-muted/70">
                        {row.priceSource === "AsicProfit"
                          ? "PSU/warranty not listed"
                          : `${row.psuIncluded ? "PSU incl." : "No PSU"} · ${row.warrantyMonths >= 12 ? `${Math.round(row.warrantyMonths / 12)}y` : `${row.warrantyMonths}m`} warranty`}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`text-sm font-semibold ${
                          row.availability === "In stock"
                            ? "text-accent"
                            : row.availability === "Pre-order"
                              ? "text-amber"
                              : "text-muted"
                        }`}
                      >
                        {row.availability}
                      </span>
                      <span className="block text-sm text-muted/70">
                        updated {updatedLabel(row.updatedAt)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className="text-sm font-bold tabular-nums text-ink">{money(total, 0)}</span>
                      <span className="block text-sm text-muted/70">
                        {row.shipping
                          ? `incl. ${money(row.shipping, 0)} shipping`
                          : row.priceSource === "AsicProfit"
                            ? "shipping not listed"
                            : "free shipping"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right text-sm tabular-nums text-muted">{money(total / hashrate, 2)}</td>
                    <td className="px-4 py-3 text-right text-sm tabular-nums text-muted">{roi ? `${roi.toLocaleString("en-US")} d` : "Never"}</td>
                    <td className="px-4 py-3 text-right">
                      <a
                        href={shopHref(row)}
                        target={shopHref(row).startsWith("http") ? "_blank" : undefined}
                        rel={shopHref(row).startsWith("http") ? "noopener sponsored" : undefined}
                        className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-sm font-bold ${
                          row.availability === "Out of stock" ? "btn-ghost" : "btn-primary"
                        }`}
                      >
                        {row.availability === "Out of stock" ? "Notify me" : "Shop now"}
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </a>
                    </td>
                  </tr>
                );
              })}
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-sm text-muted">
                    {offers.length ? "No offers match these filters." : "No seller lists this miner yet."}
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>
      <p className="flex items-start gap-1.5 text-sm leading-relaxed text-muted/70">
        <Info className="mt-0.5 h-3 w-3 shrink-0" />
        &ldquo;Recommended&rdquo; shows paid plans first (Gold, then Silver, then Bronze). A paid plan changes position only, never
        the price or data shown. Buyers pay sellers directly.{offers.some((offer) => offer.vendor.sample) ? " Listings marked Sample are placeholders until sellers join." : ""}
      </p>
    </div>
  );
}
