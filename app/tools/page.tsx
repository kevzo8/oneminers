import type { Metadata } from "next";
import Link from "next/link";
import {
  Activity,
  ArrowUpRight,
  Bot,
  Calculator,
  Database,
  FileCheck2,
  Globe2,
  GraduationCap,
  LineChart,
  Server,
  Store,
  Wallet,
} from "lucide-react";
import { Breadcrumbs, PageShell } from "@/components/directory/ui";

export const metadata: Metadata = {
  title: "Every mining tool in one place",
  description: "Jump to MinerPicks tools for ASIC profitability, coins, rankings, hosting, calculators, data sources, glossary and seller tools.",
  alternates: { canonical: "/tools" },
};

const tools = [
  { icon: Activity, title: "ASIC directory", href: "/miners", text: "All 624 miners, sortable by profit, price and efficiency.", color: "#b9ff66" },
  { icon: Database, title: "Coins", href: "/coins", text: "Price, network hashrate and rewards for every mineable coin.", color: "#4de1ff" },
  { icon: LineChart, title: "Rankings", href: "/rankings", text: "Live, transparent scores across every algorithm and brand.", color: "#c4a1ff" },
  { icon: Server, title: "Hosting", href: "/hosting", text: "Compare miner profit at every hosting site, from 3.6¢/kWh.", color: "#ffd166" },
  { icon: Globe2, title: "Data sources", href: "/data", text: "Where every number comes from and how it is checked.", color: "#60a5fa" },
  { icon: Calculator, title: "Calculators", href: "/tools/calculator", text: "Hashrate conversion and power-cost modelling.", color: "#34d399" },
  { icon: GraduationCap, title: "Glossary", href: "/glossary", text: "Plain-English definitions of mining terms.", color: "#2dd4bf" },
  { icon: Bot, title: "AI assistant", href: "/tools/assistant", text: "Ask in plain words and get answers from live data.", color: "#ff8fa3" },
  { icon: Wallet, title: "Seller portal", href: "/vendor-portal", text: "Manage your listings, prices and company profile.", color: "#fb923c" },
  { icon: FileCheck2, title: "Widgets", href: "/widgets", text: "Embed live miner data on your own site.", color: "#2f7bff" },
  { icon: Database, title: "Quality report", href: "/quality", text: "Data provenance, coverage and known limitations.", color: "#f87171" },
  { icon: Store, title: "Sell miners", href: "/sell", text: "List your stock and reach buyers directly.", color: "#a3e635" },
];

export default function ToolsPage() {
  return (
    <PageShell>
      <div className="mx-auto w-full max-w-7xl space-y-8 px-5 sm:px-8">
        <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Tools" }]} />
        <div className="max-w-3xl">
          <div className="chip text-aqua">MinerPicks toolbox</div>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-ink sm:text-5xl">Every tool, in one place</h1>
          <p className="mt-3 text-lg leading-relaxed text-muted">Jump straight to any page or tool.</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tools.map((tool) => (
            <Link
              key={tool.href}
              href={tool.href}
              className="surface card-lift group relative overflow-hidden rounded-2xl p-5"
              style={{ borderColor: `${tool.color}66`, background: `linear-gradient(135deg, ${tool.color}16, transparent 55%)` }}
            >
              <span className="absolute -right-16 -top-16 h-40 w-40 rounded-full opacity-20 blur-3xl" style={{ background: tool.color }} aria-hidden="true" />
              <div className="relative flex items-start justify-between gap-3">
                <span
                  className="grid h-10 w-10 place-items-center rounded-xl border"
                  style={{ borderColor: `${tool.color}55`, background: `${tool.color}1f`, color: tool.color }}
                >
                  <tool.icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <ArrowUpRight className="h-4 w-4 text-muted transition-colors group-hover:text-ink" aria-hidden="true" />
              </div>
              <h2 className="relative mt-4 text-lg font-bold text-ink">{tool.title}</h2>
              <p className="relative mt-2 text-base leading-7 text-muted">{tool.text}</p>
            </Link>
          ))}
        </div>
      </div>
    </PageShell>
  );
}
