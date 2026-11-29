"use client";

import { useMoney } from "@/lib/useMoney";
import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, ArrowUpRight, Home } from "lucide-react";
import { dailyProfit } from "@/lib/economics";
import { HOSTING_SITES, HOSTING_SOURCE } from "@/lib/hosting";
import { useMiningSettings } from "@/lib/useMiningSettings";
import SearchSelect from "./SearchSelect";
import { Flag } from "./ui";

export type HostableMiner = { slug: string; label: string; incomeUsd: number; powerW: number };

type HostSortKey = "location" | "rate" | "capacity" | "cost" | "profit" | "month";

export default function HostingCompare({ miners, fixedSlug }: { miners: HostableMiner[]; fixedSlug?: string }) {
  const [settings] = useMiningSettings();
  const money = useMoney();
  const [slug, setSlug] = useState(fixedSlug ?? miners[0]?.slug ?? "");
  const [sort, setSort] = useState<{ key: HostSortKey; dir: "asc" | "desc" }>({ key: "profit", dir: "desc" });
  const miner = miners.find((item) => item.slug === slug) ?? miners[0];

  const rows = useMemo(() => {
    if (!miner) return [];
    const values = HOSTING_SITES.map((site) => {
      const result = dailyProfit(miner.incomeUsd, miner.powerW, { electricity: site.rate, poolFee: settings.poolFee });
      return { site, ...result };
    });
    const direction = sort.dir === "asc" ? 1 : -1;
    return values.sort((a, b) => {
      if (sort.key === "location") return a.site.name.localeCompare(b.site.name) * direction;
      if (sort.key === "rate") return (a.site.rate - b.site.rate) * direction;
      if (sort.key === "capacity") return (a.site.capacityMW - b.site.capacityMW) * direction;
      if (sort.key === "cost") return (a.electricity - b.electricity) * direction;
      if (sort.key === "month") return (a.profit * 30 - b.profit * 30) * direction;
      return (a.profit - b.profit) * direction;
    });
  }, [miner, settings.poolFee, sort]);

  function sortBy(key: HostSortKey) {
    setSort((current) => ({ key, dir: current.key === key && current.dir === "desc" ? "asc" : "desc" }));
  }

  function header(label: string, key: HostSortKey, align: "left" | "right" = "right") {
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

  if (!miner) return null;
  const own = dailyProfit(miner.incomeUsd, miner.powerW, settings);
  const best = rows[0];
  const uplift = best ? best.profit - own.profit : 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        {fixedSlug ? null : (
          <div className="block sm:w-96">
            <span className="text-xs font-semibold uppercase tracking-[0.1em] text-muted">Miner</span>
            <SearchSelect
              value={slug}
              options={miners.map((item) => ({ value: item.slug, label: item.label }))}
              onChange={setSlug}
              label="Miner"
              className="mt-1.5 w-full"
            />
          </div>
        )}
        {uplift > 0 ? (
          <div className="rounded-2xl border border-accent/25 bg-accent/[0.07] px-4 py-3 text-sm text-ink">
            Hosting in <strong>{best.site.name}</strong> earns{" "}
            <strong className="text-accent">{money(uplift)}/day more</strong> than your power at ${settings.electricity.toFixed(3)}/kWh.
          </div>
        ) : null}
      </div>

      <div className="surface overflow-hidden rounded-2xl">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left">
            <thead>
              <tr className="border-b border-line text-muted">
                {header("Location", "location", "left")}
                {header("Power", "rate")}
                {header("Capacity", "capacity")}
                {header("Power cost / day", "cost")}
                {header("Profit / day", "profit")}
                {header("Profit / month", "month")}
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {rows.map(({ site, electricity, profit }) => (
                <tr key={site.id} className="border-b border-line/60 hover:bg-panel-soft">
                  <td className="px-4 py-3">
                    <Flag code={site.countryCode} label={site.name} />
                  </td>
                  <td className="px-4 py-3 text-right text-sm tabular-nums text-ink">{(site.rate * 100).toFixed(1)}¢/kWh</td>
                  <td className="px-4 py-3 text-right text-sm tabular-nums text-muted">{site.capacityMW} MW</td>
                  <td className="px-4 py-3 text-right text-sm tabular-nums text-muted">{money(-electricity)}</td>
                  <td className={`px-4 py-3 text-right text-base font-bold tabular-nums ${profit >= 0 ? "text-accent" : "text-red-400"}`}>{money(profit)}</td>
                  <td className={`px-4 py-3 text-right text-sm tabular-nums ${profit >= 0 ? "text-ink" : "text-red-400"}`}>{money(profit * 30, 0)}</td>
                  <td className="px-4 py-3 text-right">
                    <a href={`${site.url}?ref=miner-directory`} target="_blank" rel="noopener" className="inline-flex items-center gap-1 text-sm font-bold text-aqua hover:text-accent">
                      Host here <ArrowUpRight className="h-4 w-4" />
                    </a>
                  </td>
                </tr>
              ))}
              <tr className="bg-panel-soft">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2 text-sm font-semibold text-muted">
                    <Home className="h-4 w-4" /> Your own power
                  </div>
                  <span className="text-sm text-muted/70">set in the power control</span>
                </td>
                <td className="px-4 py-3 text-right text-sm tabular-nums text-muted">{(settings.electricity * 100).toFixed(1)}¢/kWh</td>
                <td className="px-4 py-3 text-right text-sm text-muted">—</td>
                <td className="px-4 py-3 text-right text-sm tabular-nums text-muted">{money(-own.electricity)}</td>
                <td className={`px-4 py-3 text-right text-base font-bold tabular-nums ${own.profit >= 0 ? "text-accent" : "text-red-400"}`}>{money(own.profit)}</td>
                <td className={`px-4 py-3 text-right text-sm tabular-nums ${own.profit >= 0 ? "text-ink" : "text-red-400"}`}>{money(own.profit * 30, 0)}</td>

                <td />
              </tr>
            </tbody>
          </table>
        </div>
      </div>
      <p className="text-sm leading-relaxed text-muted/70">
        Live income at today&apos;s difficulty and prices, {settings.poolFee}% pool fee. {HOSTING_SOURCE} Model availability per site varies,
        especially for hydro and immersion units.
      </p>
    </div>
  );
}
