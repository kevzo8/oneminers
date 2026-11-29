import { v } from "convex/values";
import { internalAction, internalMutation, query, type ActionCtx } from "./_generated/server";
import { internal } from "./_generated/api";

type SyncResult = { source: string; datasets: string[]; skipped?: boolean; error?: string };

function snapshotSize(data: unknown) {
  if (Array.isArray(data)) return data.length;
  if (data && typeof data === "object") {
    const arrays = Object.values(data).filter(Array.isArray);
    if (arrays.length) return arrays.reduce((total, values) => total + values.length, 0);
    return Object.keys(data).length;
  }
  return 0;
}

async function fetchJson(url: string, headers?: Record<string, string>) {
  const response = await fetch(url, {
    headers: { "User-Agent": "MinerPicksExternalSources/1.0", ...(headers ?? {}) },
    signal: AbortSignal.timeout(15000)
  });
  if (!response.ok) throw new Error(`${response.status} ${url}`);
  return await response.json();
}

export const saveSnapshot = internalMutation({
  args: {
    source: v.string(),
    dataset: v.string(),
    data: v.any()
  },
  handler: async (ctx, args) => {
    await ctx.db.insert("externalSnapshots", {
      source: args.source,
      dataset: args.dataset,
      data: args.data,
      retrievedAt: Date.now()
    });
  }
});

export const summary = query({
  args: {},
  handler: async (ctx) => {
    const rows = await ctx.db.query("externalSnapshots").order("desc").take(500);
    const seen = new Map<string, { source: string; dataset: string; retrievedAt: number; size: number }>();
    for (const row of rows) {
      const key = `${row.source}:${row.dataset}`;
      if (seen.has(key)) continue;
      seen.set(key, {
        source: row.source,
        dataset: row.dataset,
        retrievedAt: row.retrievedAt,
        size: snapshotSize(row.data)
      });
    }
    return [...seen.values()].sort((a, b) => b.retrievedAt - a.retrievedAt);
  }
});

async function save(ctx: ActionCtx, source: string, dataset: string, data: unknown) {
  await ctx.runMutation(internal.externalSources.saveSnapshot, { source, dataset, data });
}

export const syncWhatToMine = internalAction({
  args: {},
  handler: async (ctx): Promise<SyncResult> => {
    const key = process.env.WHATTOMINE_API_KEY;
    const datasets: string[] = [];
    try {
      if (key) {
        const headers = { Authorization: `Token ${key}` };
        const [asics, coins, algorithms] = await Promise.all([
          fetchJson("https://whattomine.com/api/v1/asics", headers),
          fetchJson("https://whattomine.com/api/v1/coins", headers),
          fetchJson("https://whattomine.com/api/v1/algorithms", headers)
        ]);
        await save(ctx, "whattomine", "asics", asics);
        await save(ctx, "whattomine", "coins", coins);
        await save(ctx, "whattomine", "algorithms", algorithms);
        datasets.push("asics", "coins", "algorithms");
      } else {
        const [asics, coins] = await Promise.all([
          fetchJson("https://whattomine.com/asic.json"),
          fetchJson("https://whattomine.com/coins.json")
        ]);
        await save(ctx, "whattomine", "asics", asics);
        await save(ctx, "whattomine", "coins", coins);
        datasets.push("asics", "coins");
      }
      return { source: "whattomine", datasets };
    } catch (error) {
      return { source: "whattomine", datasets, error: error instanceof Error ? error.message : String(error) };
    }
  }
});

export const syncMiningNow = internalAction({
  args: {},
  handler: async (ctx): Promise<SyncResult> => {
    const url = process.env.MININGNOW_API_URL;
    const key = process.env.MININGNOW_API_KEY;
    if (!url) return { source: "miningnow", datasets: [], skipped: true };
    try {
      const data = await fetchJson(url, key ? { Authorization: `Bearer ${key}` } : undefined);
      await save(ctx, "miningnow", "miners", data);
      return { source: "miningnow", datasets: ["miners"] };
    } catch (error) {
      return { source: "miningnow", datasets: [], error: error instanceof Error ? error.message : String(error) };
    }
  }
});

export const syncAsicMinerValue = internalAction({
  args: {},
  handler: async (ctx): Promise<SyncResult> => {
    const url = process.env.ASICMINERVALUE_API_URL;
    const key = process.env.ASICMINERVALUE_API_KEY;
    if (!url) return { source: "asicminervalue", datasets: [], skipped: true };
    try {
      const data = await fetchJson(url, key ? { Authorization: `Bearer ${key}` } : undefined);
      await save(ctx, "asicminervalue", "miners", data);
      return { source: "asicminervalue", datasets: ["miners"] };
    } catch (error) {
      return { source: "asicminervalue", datasets: [], error: error instanceof Error ? error.message : String(error) };
    }
  }
});

export const syncAll = internalAction({
  args: {},
  handler: async (ctx): Promise<SyncResult[]> => {
    const whatToMine = await ctx.runAction(internal.externalSources.syncWhatToMine, {});
    const miningNow = await ctx.runAction(internal.externalSources.syncMiningNow, {});
    const asicMinerValue = await ctx.runAction(internal.externalSources.syncAsicMinerValue, {});
    return [whatToMine, miningNow, asicMinerValue];
  }
});
