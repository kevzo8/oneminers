import { HOSTING_SITES } from "@/lib/hosting";
import { Flag } from "./ui";

export default function HostingLocations({ className = "" }: { className?: string }) {
  return (
    <div className={`grid grid-cols-2 gap-1.5 ${className}`}>
      {HOSTING_SITES.map((site) => (
        <div key={site.id} className="flex min-w-0 items-center justify-between gap-2 rounded-lg border border-line bg-panel-soft px-2.5 py-1.5 text-sm">
          <Flag code={site.countryCode} label={site.name} />
          <span className="shrink-0 font-semibold tabular-nums text-ink">{(site.rate * 100).toFixed(1)}¢</span>
        </div>
      ))}
    </div>
  );
}
