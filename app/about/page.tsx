import type { Metadata } from "next";
import { ArrowUpRight, Database, Gauge, ShieldCheck } from "lucide-react";
import { Breadcrumbs, PageShell } from "@/components/directory/ui";
import { BRAND, PARTNER } from "@/lib/brand";
import { HOSTING_PROVIDER } from "@/lib/hosting";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: `About ${BRAND.name}`,
  description: `How ${BRAND.name} sources ASIC miner data, calculates profitability and keeps seller offers honest.`,
  alternates: { canonical: "/about" },
};

const pillars = [
  {
    icon: Database,
    title: "Real data, not filler",
    text: "Miner specs, network hashrate, block rewards and prices come from named sources. Unknown values stay blank instead of being guessed.",
  },
  {
    icon: Gauge,
    title: "Profit at your power price",
    text: "Every profit figure uses the electricity price and pool fee you choose. Currency selection is a display conversion; the underlying calculation stays in USD per kWh.",
  },
  {
    icon: ShieldCheck,
    title: "Clear provenance",
    text: "The /data page lists sources, refresh cadence and licensing. Seller prices are labelled as seller-provided, and first-party AsicProfit data is disclosed.",
  },
];

export default function AboutPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: BRAND.name,
    url: SITE_URL,
    logo: `${SITE_URL}/icon.svg`,
    description: BRAND.description,
   knowsAbout: ["ASIC miners", "mining profitability", "ASIC hosting", "crypto mining prices"],
  };

  return (
    <PageShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="mx-auto w-full max-w-5xl space-y-8 px-5 sm:px-8">
        <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "About" }]} />
        <div className="max-w-3xl">
          <div className="chip text-aqua">About</div>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-ink sm:text-5xl">
            Mining data you can <span className="text-gradient">actually check.</span>
          </h1>
          <p className="mt-4 text-lg leading-relaxed text-muted">
            {BRAND.name} tracks what ASIC miners earn, what sellers charge and what hosting costs. The goal is simple: give miners a
            clean, honest comparison page instead of a wall of unsourced numbers.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {pillars.map((pillar) => (
            <div key={pillar.title} className="surface rounded-2xl p-5">
              <pillar.icon className="h-5 w-5 text-accent" aria-hidden="true" />
              <h2 className="mt-3 text-lg font-bold text-ink">{pillar.title}</h2>
              <p className="mt-2 text-base leading-7 text-muted">{pillar.text}</p>
            </div>
          ))}
        </div>

        <div className="surface rounded-2xl p-6">
          <h2 className="text-xl font-bold text-ink">Where the numbers come from</h2>
          <p className="mt-3 text-base leading-7 text-muted">
            Network hashrate, block reward and miner data are primarily sourced from BackPoW. Major coin prices come from CoinGecko.
            Bitcoin network data comes from mempool.space. Product images, vendor listings and seller offers from AsicProfit are used
            as a first-party source and disclosed in the footnote. Hosting rates and capacity are published by {HOSTING_PROVIDER}.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <a href="/data" className="btn-primary px-4 py-2 text-sm">
              Read the data policy <ArrowUpRight className="h-4 w-4" />
            </a>
            <a href="/best-asic-miners" className="btn-ghost px-4 py-2 text-sm">
              See top miners <ArrowUpRight className="h-4 w-4" />
            </a>
            <a href="/press" className="btn-ghost px-4 py-2 text-sm">
              Press kit <ArrowUpRight className="h-4 w-4" />
            </a>
          </div>
        </div>

        <div className="surface rounded-2xl p-6">
          <h2 className="text-xl font-bold text-ink">Partnerships</h2>
          <p className="mt-3 text-base leading-7 text-muted">
            Sellers can list their company and offers through the seller portal. Verified partners display a “Trusted partner of {PARTNER.name}”
            badge after their link back to {PARTNER.host} is checked server-side.
          </p>
        </div>
      </div>
    </PageShell>
  );
}
