import type { Metadata } from "next";
import { ArrowUpRight, Building2, Database, Mail } from "lucide-react";
import { Breadcrumbs, PageShell } from "@/components/directory/ui";
import { BRAND } from "@/lib/brand";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: `${BRAND.name} press kit and media resources`,
  description: `About ${BRAND.name}, suggested attribution, brand assets and data-policy links for writers and researchers.`,
  alternates: { canonical: "/press" },
};

export default function PressPage() {
  return (
    <PageShell>
      <div className="mx-auto w-full max-w-5xl space-y-8 px-5 sm:px-8">
        <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Press" }]} />
        <div className="max-w-3xl">
          <div className="chip text-aqua">Press kit</div>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-ink sm:text-5xl">
            Write about <span className="text-gradient">MinerPicks.</span>
          </h1>
          <p className="mt-4 text-lg leading-relaxed text-muted">
            Use this page for accurate descriptions, attribution and source links. We do not provide logos for sale, and we do not ask
            writers to present profitability as investment advice.
          </p>
        </div>

        <div className="surface rounded-2xl p-6">
          <h2 className="text-xl font-bold text-ink">Suggested attribution</h2>
          <p className="mt-3 text-base leading-7 text-muted">
            “{BRAND.name} tracks ASIC miner profitability, seller prices and hosting rates using live network data and disclosed sources.”
          </p>
          <p className="mt-2 text-sm text-muted/70">Include the page title, retrieval date and canonical URL when citing a number.</p>
          <pre className="mt-4 overflow-x-auto rounded-xl border border-line bg-bg p-3 text-sm leading-relaxed text-aqua">
            {`MinerPicks — ${SITE_URL}/data — retrieved November 29, 2026`}
          </pre>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <div id="brand" className="surface scroll-mt-28 rounded-2xl p-5">
            <Building2 className="h-5 w-5 text-accent" aria-hidden="true" />
            <h2 className="mt-3 text-lg font-bold text-ink">Brand assets</h2>
            <p className="mt-2 text-base leading-7 text-muted">Wordmark, colour tokens, icon usage and do/don’t rules are in the media kit.</p>
            <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-muted">
              Pickaxe mark, MINER + PICKS wordmark <ArrowUpRight className="h-4 w-4" />
            </span>
          </div>
          <div className="surface rounded-2xl p-5">
            <Database className="h-5 w-5 text-accent" aria-hidden="true" />
            <h2 className="mt-3 text-lg font-bold text-ink">Data policy</h2>
            <p className="mt-2 text-base leading-7 text-muted">Sources, licences, refresh times and the field-by-field source of truth.</p>
            <a href="/data" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-aqua hover:text-accent">
              Data sources <ArrowUpRight className="h-4 w-4" />
            </a>
          </div>
          <div className="surface rounded-2xl p-5">
            <Mail className="h-5 w-5 text-accent" aria-hidden="true" />
            <h2 className="mt-3 text-lg font-bold text-ink">Media contact</h2>
            <p className="mt-2 text-base leading-7 text-muted">Use the site contact form for interviews, corrections and partnership questions.</p>
            <a href="/#contact" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-aqua hover:text-accent">
              Contact us <ArrowUpRight className="h-4 w-4" />
            </a>
          </div>
        </div>
      </div>
    </PageShell>
  );
}
