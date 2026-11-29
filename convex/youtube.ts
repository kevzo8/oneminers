import { v } from "convex/values";
import { internalAction, internalMutation, internalQuery } from "./_generated/server";
import { internal } from "./_generated/api";
import type { Doc } from "./_generated/dataModel";

const VARIANTS = ["pro", "xp", "plus", "hyd", "hydro", "immersion", "imm", "air", "se", "j", "k", "max", "mini", "ultra", "lite"];

type MinerTarget = { slug: string; manufacturer: string; model: string };
type VideoItem = {
  minerSlug: string;
  title: string;
  sourceUrl: string;
  embedUrl: string;
  thumbnailUrl?: string;
  creatorName: string;
  creatorUrl: string;
  publishedAt?: number;
  description: string;
  official: boolean;
};

function compact(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "");
}

function phrasePresent(text: string, phrase: string) {
  const normalized = text.replace(/[^a-z0-9]+/gi, " ").trim();
  const escaped = phrase.replace(/[^a-z0-9]+/gi, " ").trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  if (!escaped) return false;
  return new RegExp(`(^| )${escaped}( |$)`, "i").test(normalized);
}

function variantConflict(title: string, model: string) {
  const target = model.toLowerCase();
  return VARIANTS.some((word) => new RegExp(`\\b${word}\\b`, "i").test(title) && !target.includes(word));
}

function publishedAt(value: unknown) {
  const time = Date.parse(String(value ?? ""));
  return Number.isFinite(time) ? time : undefined;
}

function isExactMatch(item: { title: string; description: string }, target: MinerTarget) {
  const title = item.title || "";
  const text = `${title} ${item.description || ""}`;
  if (!phrasePresent(title, target.model)) return false;
  if (!phrasePresent(text, target.manufacturer)) return false;
  if (variantConflict(title, target.model)) return false;
  return true;
}

function isOfficialChannel(channel: string, manufacturer: string) {
  const value = channel.toLowerCase();
  return value.includes("asicprofit") || value.includes(compact(manufacturer).slice(0, 5));
}

type SearchResult = { videoId: string; snippet: Record<string, unknown> };

async function searchVideos(query: string, key: string): Promise<SearchResult[]> {
  const url = new URL("https://www.googleapis.com/youtube/v3/search");
  url.searchParams.set("part", "snippet");
  url.searchParams.set("type", "video");
  url.searchParams.set("maxResults", "8");
  url.searchParams.set("q", query);
  url.searchParams.set("key", key);
  const response = await fetch(url);
  if (!response.ok) throw new Error(`YouTube search failed: ${response.status}`);
  const data = await response.json();
  return (data.items || []).map((item: Record<string, unknown>) => {
    const snippet = (item.snippet || {}) as Record<string, unknown>;
    const id = (item.id || {}) as Record<string, unknown>;
    return { videoId: String(id.videoId || ""), snippet };
  }).filter((item: { videoId: string }) => item.videoId);
}

async function videoDetails(ids: string[], key: string) {
  if (!ids.length) return [];
  const url = new URL("https://www.googleapis.com/youtube/v3/videos");
  url.searchParams.set("part", "snippet,status,contentDetails");
  url.searchParams.set("id", ids.join(","));
  url.searchParams.set("key", key);
  const response = await fetch(url);
  if (!response.ok) throw new Error(`YouTube details failed: ${response.status}`);
  const data = await response.json();
  return data.items || [];
}

export const listTargets = internalQuery({
  args: {},
  handler: async (ctx) => {
    return (await ctx.db.query("miners").withIndex("by_active", (q) => q.eq("active", true)).take(2000)).map((miner) => ({
      slug: miner.slug,
      manufacturer: miner.manufacturer,
      model: miner.model
    }));
  }
});

export const listVideos = internalQuery({
  args: {},
  handler: async (ctx) => {
    const rows = await ctx.db.query("minerMedia").withIndex("by_status", (q) => q.eq("usageStatus", "approved")).take(5000);
    return rows
      .filter((row) => row.mediaType === "video")
      .map((row) => ({ minerSlug: row.minerSlug, sourceUrl: row.sourceUrl }));
  }
});

export const applyVideos = internalMutation({
  args: {
    items: v.array(
      v.object({
        minerSlug: v.string(),
        title: v.string(),
        sourceUrl: v.string(),
        embedUrl: v.string(),
        thumbnailUrl: v.optional(v.string()),
        creatorName: v.string(),
        creatorUrl: v.string(),
        publishedAt: v.optional(v.number()),
        description: v.string(),
        official: v.boolean()
      })
    )
  },
  handler: async (ctx, { items }) => {
    let created = 0;
    let updated = 0;
    for (const item of items) {
      const rows = await ctx.db.query("minerMedia").withIndex("by_miner", (q) => q.eq("minerSlug", item.minerSlug)).collect();
      const current = rows.find((row) => row.sourceUrl === item.sourceUrl);
      const fields = {
        minerSlug: item.minerSlug,
        mediaType: "video" as const,
        sourceType: item.official ? ("official" as const) : ("influencer" as const),
        title: item.title,
        sourceUrl: item.sourceUrl,
        embedUrl: item.embedUrl,
        thumbnailUrl: item.thumbnailUrl,
        creatorName: item.creatorName,
        creatorUrl: item.creatorUrl,
        publishedAt: item.publishedAt,
        attribution: item.creatorName,
        consentStatus: "granted" as const,
        usageStatus: "approved" as const,
        caption: undefined,
        modelMatchEvidence: `Exact model phrase found in video title and manufacturer/description from YouTube; source: ${item.sourceUrl}`,
        retrievedAt: Date.now(),
        reviewedAt: Date.now()
      };
      if (current) {
        await ctx.db.patch(current._id, fields);
        updated += 1;
      } else {
        await ctx.db.insert("minerMedia", fields);
        created += 1;
      }
    }
    return { created, updated };
  }
});

export const sync = internalAction({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, { limit }): Promise<{ scanned: number; processed: number; videos: number; error?: string }> => {
    const key = process.env.YOUTUBE_API_KEY;
    if (!key) return { scanned: 0, processed: 0, videos: 0, error: "YOUTUBE_API_KEY is not set." };

    const targets: MinerTarget[] = await ctx.runQuery(internal.youtube.listTargets, {});
    const existing: { minerSlug: string; sourceUrl: string }[] = await ctx.runQuery(internal.youtube.listVideos, {});
    const seen = new Set(existing.map((row) => row.sourceUrl));
    const batch = targets.slice(0, Math.min(Math.max(limit ?? 20, 1), 80));
    const items: VideoItem[] = [];
    let processed = 0;

    for (const target of batch) {
      try {
        const results = await searchVideos(`${target.manufacturer} ${target.model} ASIC miner review`, key);
        const details = await videoDetails(results.slice(0, 8).map((row) => row.videoId), key);
        for (const detail of details) {
          const snippet = (detail.snippet || {}) as Record<string, { videoId?: string }>;
          const status = (detail.status || {}) as Record<string, unknown>;
          if (status.privacyStatus !== "public" || status.embeddable === false) continue;
          const videoId = String(detail.id || "");
          const title = String(snippet.title || "");
          const description = String(snippet.description || "");
          const channelTitle = String(snippet.channelTitle || "");
          const sourceUrl = `https://www.youtube.com/watch?v=${videoId}`;
          if (seen.has(sourceUrl) || !isExactMatch({ title, description }, target)) continue;
          seen.add(sourceUrl);
          items.push({
            minerSlug: target.slug,
            title,
            sourceUrl,
            embedUrl: `https://www.youtube.com/embed/${videoId}`,
            thumbnailUrl: ((snippet.thumbnails || {}) as Record<string, { url?: string } | undefined>).medium?.url ||
              ((snippet.thumbnails || {}) as Record<string, { url?: string } | undefined>).default?.url,
            creatorName: channelTitle,
            creatorUrl: `https://www.youtube.com/channel/${String(snippet.channelId || "")}`,
            publishedAt: publishedAt(snippet.publishedAt),
            description,
            official: isOfficialChannel(channelTitle, target.manufacturer)
          });
        }
        processed += 1;
      } catch {
        continue;
      }
      await new Promise((resolve) => setTimeout(resolve, 100));
    }

    const result = await ctx.runMutation(internal.youtube.applyVideos, { items });
    return { scanned: targets.length, processed, videos: result.created + result.updated };
  }
});
