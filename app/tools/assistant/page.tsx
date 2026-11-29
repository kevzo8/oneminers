import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Bot, Sparkles } from "lucide-react";
import ChatWidget from "@/components/ChatWidget";
import AssistantQuickTools from "@/components/directory/AssistantQuickTools";
import { Breadcrumbs, PageShell } from "@/components/directory/ui";

export const metadata: Metadata = {
  title: "MinerPicks AI mining assistant",
  description: "Ask plain-English ASIC mining questions and use quick calculators for break-even, payback and glossary definitions.",
  alternates: { canonical: "/tools/assistant" },
};

export default function AssistantPage() {
  return (
    <PageShell>
      <div className="mx-auto w-full max-w-7xl space-y-8 px-5 sm:px-8">
        <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Tools", href: "/tools" }, { label: "AI assistant" }]} />
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <div className="chip flex w-fit items-center gap-1.5 text-accent">
              <Bot className="h-3.5 w-3.5" /> AI mining assistant
            </div>
            <h1 className="mt-4 text-3xl font-bold tracking-tight text-ink sm:text-5xl">
              Ask in plain words. <span className="text-gradient">Get real numbers.</span>
            </h1>
            <p className="mt-3 text-lg leading-relaxed text-muted">
              Ask about miner earnings, hosting, selling or glossary terms. You can also use the deterministic calculators below without
              the assistant.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/tools/calculator" className="btn-ghost px-4 py-2.5 text-sm">
              Full calculator <ArrowUpRight className="h-4 w-4" />
            </Link>
            <Link href="/glossary" className="btn-ghost px-4 py-2.5 text-sm">
              Full glossary <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr] lg:items-start">
          <ChatWidget inline />
          <div className="space-y-4">
            <div className="surface rounded-2xl p-5">
              <div className="flex items-center gap-2 text-lg font-bold text-ink">
                <Sparkles className="h-5 w-5 text-accent" aria-hidden="true" /> Good questions to ask
              </div>
              <ul className="mt-3 space-y-2 text-base leading-7 text-muted">
                <li>“Which miner pays back fastest at 4¢/kWh?”</li>
                <li>“What would hosting in Nigeria earn?”</li>
                <li>“Explain J/TH like I’m new to mining.”</li>
                <li>“Where can I list miners for sale?”</li>
              </ul>
            </div>
            <div className="surface rounded-2xl p-5">
              <h2 className="text-lg font-bold text-ink">What the assistant uses</h2>
              <p className="mt-2 text-base leading-7 text-muted">
                Live miner profitability, coin network data, seller prices, hosting rates and the glossary. Answers are estimates and
                are not investment advice.
              </p>
            </div>
          </div>
        </div>

        <AssistantQuickTools />
      </div>
    </PageShell>
  );
}
