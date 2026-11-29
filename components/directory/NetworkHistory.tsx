"use client";

import { useState } from "react";
import type { NetworkPoint } from "@/lib/directory";

const METRICS = [
  { key: "hashpricePerPh", label: "Hashprice", format: (v: number) => `$${v.toFixed(2)} /PH/day` },
  { key: "btcHashrateEh", label: "Network hashrate", format: (v: number) => `${v.toFixed(1)} EH/s` },
  { key: "btcUsd", label: "BTC price", format: (v: number) => `$${Math.round(v).toLocaleString("en-US")}` },
] as const;

export default function NetworkHistory({ points }: { points: NetworkPoint[] }) {
  const [metric, setMetric] = useState<(typeof METRICS)[number]>(METRICS[0]);

  if (points.length < 2) {
    return (
      <p className="py-10 text-center text-sm text-muted">
        {points.length
          ? `Recording hourly since ${new Date(points[0].t).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}. The chart appears once there's more data.`
          : "History is being recorded every hour. The chart appears once there's enough data."}
      </p>
    );
  }

  const values = points.map((p) => p[metric.key]);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const w = 760;
  const h = 240;
  const pad = { top: 16, right: 16, bottom: 40, left: 92 };
  const plotW = w - pad.left - pad.right;
  const plotH = h - pad.top - pad.bottom;
  const t0 = points[0].t;
  const t1 = points[points.length - 1].t;
  const x = (t: number) => pad.left + ((t - t0) / (t1 - t0 || 1)) * plotW;
  const y = (v: number) => pad.top + (1 - (v - min) / span) * plotH;
  const path = points.map((p, i) => `${i ? "L" : "M"}${x(p.t).toFixed(1)},${y(p[metric.key]).toFixed(1)}`).join(" ");
  const yTicks = [min, min + span / 2, max];
  const xTicks = [t0, t0 + (t1 - t0) / 2, t1];
  const last = values[values.length - 1];
  const change = ((last - values[0]) / (values[0] || 1)) * 100;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-full border border-line bg-panel-soft p-1">
          {METRICS.map((m) => (
            <button key={m.key} type="button" onClick={() => setMetric(m)} className={`rounded-full px-3 py-1 text-sm font-semibold ${metric.key === m.key ? "bg-white/10 text-ink" : "text-muted hover:text-ink"}`}>
              {m.label}
            </button>
          ))}
        </div>
        <div className="text-sm">
          <span className="font-bold tabular-nums text-ink">{metric.format(last)}</span>
          <span className={`ml-2 text-sm font-semibold ${change >= 0 ? "text-accent" : "text-red-400"}`}>
            {change >= 0 ? "+" : ""}
            {change.toFixed(2)}%
          </span>
        </div>
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} className="mt-3 h-60 w-full" role="img" aria-label={`${metric.label} over time`}>
        {yTicks.map((tick) => (
          <g key={tick}>
            <line x1={pad.left} x2={w - pad.right} y1={y(tick)} y2={y(tick)} stroke="rgba(255,255,255,0.12)" strokeDasharray="4 4" />
            <text x={pad.left - 8} y={y(tick) + 4} textAnchor="end" fontSize={12} fill="currentColor" opacity={0.7}>
              {metric.format(tick)}
            </text>
          </g>
        ))}
        {xTicks.map((tick) => (
          <text key={tick} x={x(tick)} y={h - 16} textAnchor={tick === t0 ? "start" : tick === t1 ? "end" : "middle"} fontSize={12} fill="currentColor" opacity={0.7}>
            {new Date(tick).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
          </text>
        ))}
        <text x={18} y={h / 2} transform={`rotate(-90 18 ${h / 2})`} textAnchor="middle" fontSize={12} fill="currentColor" opacity={0.75}>
          {metric.label}
        </text>
        <text x={(pad.left + w - pad.right) / 2} y={h - 2} textAnchor="middle" fontSize={12} fill="currentColor" opacity={0.75}>
          Date
        </text>
        <path d={path} fill="none" stroke="#4de1ff" strokeWidth="2" strokeLinejoin="round" />
      </svg>
    </div>
  );
}
