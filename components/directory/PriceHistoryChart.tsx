"use client";

import { useState } from "react";
import { formatPrice } from "@/lib/format";

export type PricePoint = { t: number; priceUsd: number };

export default function PriceHistoryChart({ points, tag }: { points: PricePoint[]; tag: string }) {
  const [hover, setHover] = useState<number | null>(null);

  if (points.length < 2) {
    return <p className="py-10 text-center text-base text-muted">Not enough price history for {tag} yet.</p>;
  }

  const values = points.map((point) => point.priceUsd);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const w = 760;
  const h = 260;
  const pad = { top: 18, right: 18, bottom: 42, left: 84 };
  const plotW = w - pad.left - pad.right;
  const plotH = h - pad.top - pad.bottom;
  const t0 = points[0].t;
  const t1 = points[points.length - 1].t;
  const x = (t: number) => pad.left + ((t - t0) / (t1 - t0 || 1)) * plotW;
  const y = (value: number) => pad.top + (1 - (value - min) / span) * plotH;
  const path = points.map((point, index) => `${index ? "L" : "M"}${x(point.t).toFixed(1)},${y(point.priceUsd).toFixed(1)}`).join(" ");
  const area = `${path} L${x(t1).toFixed(1)},${y(min).toFixed(1)} L${x(t0).toFixed(1)},${y(min).toFixed(1)} Z`;
  const yTicks = [min, min + span / 2, max];
  const xTicks = [t0, t0 + (t1 - t0) * 0.25, t0 + (t1 - t0) * 0.5, t0 + (t1 - t0) * 0.75, t1];
  const first = values[0];
  const last = values[values.length - 1];
  const change = ((last - first) / (first || 1)) * 100;
  const active = hover === null ? points[points.length - 1] : points[hover];

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-sm font-semibold text-ink">
            <span className="h-2.5 w-2.5 rounded-full bg-accent" aria-hidden="true" /> Price (USD)
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-2xl font-bold tabular-nums text-ink">{formatPrice(active.priceUsd)}</span>
            <span className="text-sm text-muted">
              {new Date(active.t).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}
            </span>
          </div>
        </div>
        <div className="text-right">
          <div className={`text-lg font-bold tabular-nums ${change >= 0 ? "text-accent" : "text-red-400"}`}>
            {change >= 0 ? "+" : ""}
            {change.toFixed(2)}%
          </div>
          <div className="text-sm text-muted">over this period</div>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="mt-3 h-64 w-full"
        role="img"
        aria-label={`${tag} price in USD over the last seven days`}
        onMouseLeave={() => setHover(null)}
        onMouseMove={(event) => {
          const rect = event.currentTarget.getBoundingClientRect();
          const px = ((event.clientX - rect.left) / rect.width) * w;
          const ratio = Math.max(0, Math.min(1, (px - pad.left) / plotW));
          const target = t0 + ratio * (t1 - t0);
          let best = 0;
          points.forEach((point, index) => {
            if (Math.abs(point.t - target) < Math.abs(points[best].t - target)) best = index;
          });
          setHover(best);
        }}
      >
        <defs>
          <linearGradient id="price-history-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#b9ff66" stopOpacity="0.24" />
            <stop offset="1" stopColor="#b9ff66" stopOpacity="0" />
          </linearGradient>
        </defs>
        {yTicks.map((tick) => (
          <g key={tick}>
            <line x1={pad.left} x2={w - pad.right} y1={y(tick)} y2={y(tick)} stroke="rgba(255,255,255,0.12)" strokeDasharray="4 4" />
            <text x={pad.left - 8} y={y(tick) + 4} textAnchor="end" fontSize={12} fill="currentColor" opacity={0.7}>
              {formatPrice(tick)}
            </text>
          </g>
        ))}
        {xTicks.map((tick) => (
          <text key={tick} x={x(tick)} y={h - 16} textAnchor={tick === t0 ? "start" : tick === t1 ? "end" : "middle"} fontSize={12} fill="currentColor" opacity={0.7}>
            {new Date(tick).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
          </text>
        ))}
        <text x={18} y={h / 2} transform={`rotate(-90 18 ${h / 2})`} textAnchor="middle" fontSize={12} fill="currentColor" opacity={0.75}>
          Price (USD)
        </text>
        <text x={(pad.left + w - pad.right) / 2} y={h - 2} textAnchor="middle" fontSize={12} fill="currentColor" opacity={0.75}>
          Date
        </text>
        <path d={area} fill="url(#price-history-fill)" />
        <path d={path} fill="none" stroke="#b9ff66" strokeWidth="2" strokeLinejoin="round" />
        {hover !== null ? <circle cx={x(active.t)} cy={y(active.priceUsd)} r="5" fill="#4de1ff" /> : null}
      </svg>
      <p className="mt-2 text-sm text-muted/70">Seven-day price history via CoinGecko where available; BackPoW snapshots otherwise.</p>
    </div>
  );
}
