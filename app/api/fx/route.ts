import { NextResponse } from "next/server";
import { CURRENCIES } from "@/lib/currency";

export const runtime = "nodejs";
export const revalidate = 600;

const ECB_CODES = CURRENCIES.filter((code) => code !== "USD" && code !== "PHP" && code !== "AED");

type RateMap = Record<string, number>;

async function frankfurterRates(): Promise<RateMap> {
  const url = `https://api.frankfurter.app/latest?from=USD&to=${ECB_CODES.join(",")}`;
  const res = await fetch(url, { next: { revalidate: 600 }, signal: AbortSignal.timeout(5000) });
  if (!res.ok) throw new Error(String(res.status));
  const data = (await res.json()) as { rates?: Record<string, number> };
  const rates: RateMap = { USD: 1 };
  for (const code of ECB_CODES) {
    const value = data.rates?.[code];
    if (value && value > 0) rates[code] = value;
  }
  return rates;
}

async function coingeckoRates(codes: readonly string[]): Promise<RateMap> {
  if (!codes.length) return {};
  const requested = Array.from(new Set([...codes, "USD"]));
  const res = await fetch(
    `https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=${requested.map((code) => code.toLowerCase()).join(",")}`,
    { next: { revalidate: 600 }, signal: AbortSignal.timeout(5000) }
  );
  if (!res.ok) throw new Error(String(res.status));
  const btc = ((await res.json()) as { bitcoin?: Record<string, number> }).bitcoin ?? {};
  const usd = btc.usd;
  if (!usd) return {};
  const rates: RateMap = {};
  for (const code of codes) {
    const value = btc[code.toLowerCase()];
    if (value && value > 0) rates[code] = value / usd;
  }
  return rates;
}

export async function GET() {
  let rates: RateMap = { USD: 1 };
  let source = "fallback";

  try {
    rates = await frankfurterRates();
    source = "frankfurter";
    const missing = CURRENCIES.filter((code) => code !== "USD" && !(code in rates));
    if (missing.length) {
    const extra = await coingeckoRates(missing);
    if (Object.keys(extra).length) Object.assign(rates, extra);
    source = Object.keys(extra).length ? "frankfurter+coingecko" : "frankfurter";

    }
  } catch {
    try {
      rates = { USD: 1, ...(await coingeckoRates(CURRENCIES.filter((code) => code !== "USD"))) };
      source = "coingecko";
    } catch {
      rates = { USD: 1 };
      source = "fallback";
    }
  }

  return NextResponse.json({ rates, source, updatedAt: Date.now() });
}
