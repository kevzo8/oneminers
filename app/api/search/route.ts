import { NextResponse } from "next/server";
import { loadDirectory } from "@/lib/directory";
import { getMarket } from "@/lib/market";
import { HOSTING_SITES } from "@/lib/hosting";
import { navLinks, utilityLinks } from "@/lib/data";
import { formatHashrate } from "@/lib/economics";

export const runtime = "nodejs";
export const revalidate = 300;

type SearchResult = { type: string; label: string; detail: string; href: string };

const editorialLinks = [
  { label: "Best ASIC miners", href: "/best-asic-miners" },
  { label: "About MinerPicks", href: "/about" },
  { label: "Press kit", href: "/press" },
  { label: "All tools", href: "/tools" },
  { label: "AI assistant", href: "/tools/assistant" },
  { label: "Profitability calculator", href: "/tools/calculator" },
  { label: "Quality report", href: "/quality" },
  { label: "Data & history", href: "/data" },
];

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get("q")?.trim().toLowerCase() ?? "";
  if (query.length < 2) return NextResponse.json({ results: [] });

  const [dir, market] = await Promise.all([loadDirectory(), getMarket()]);
  const results: SearchResult[] = [];
  const push = (result: SearchResult) => {
    if (results.length < 18) results.push(result);
  };

  for (const miner of dir.miners) {
    const name = `${miner.manufacturer} ${miner.model}`;
    if (name.toLowerCase().includes(query) || miner.algorithm.toLowerCase().includes(query)) {
      push({
        type: "Miner",
        label: name,
        detail: `${formatHashrate(miner.hashrate, miner.unit)} · ${miner.algorithm}`,
        href: `/miners/${miner.slug}`,
      });
    }
    if (results.filter((item) => item.type === "Miner").length >= 6) break;
  }

  for (const coin of market.coins) {
    if (`${coin.name} ${coin.tag} ${coin.algorithm}`.toLowerCase().includes(query)) {
      push({ type: "Coin", label: `${coin.name} (${coin.tag})`, detail: coin.algorithm, href: `/coins/${coin.id.toLowerCase()}` });
    }
    if (results.filter((item) => item.type === "Coin").length >= 6) break;
  }

  for (const vendor of dir.vendors) {
    if (`${vendor.name} ${vendor.country} ${vendor.about}`.toLowerCase().includes(query)) {
      push({ type: "Vendor", label: vendor.name, detail: vendor.country, href: `/vendors/${vendor.slug}` });
    }
    if (results.filter((item) => item.type === "Vendor").length >= 4) break;
  }

  for (const site of HOSTING_SITES) {
    if (`${site.name} ${site.countryCode}`.toLowerCase().includes(query)) {
      push({ type: "Hosting", label: site.name, detail: `${(site.rate * 100).toFixed(1)}¢/kWh · ${site.capacityMW} MW`, href: "/hosting" });
    }
  }

  const pageMatches = [...navLinks, ...utilityLinks, ...editorialLinks].filter((link) => link.label.toLowerCase().includes(query));
  for (const link of pageMatches) push({ type: "Page", label: link.label, detail: "Site section", href: link.href });

  return NextResponse.json({ results: results.slice(0, 18) });
}
