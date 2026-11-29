import { ConvexError, v } from "convex/values";
import { internalMutation, mutation, query } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import { requireAdmin } from "./users";
import { vConsentStatus, vMediaType, vSourceType, vUsageStatus } from "./schema";
import { youtubeEmbedUrl } from "../lib/media";

function trimmed(value: string | undefined) {
  const next = value?.trim();
  return next ? next : undefined;
}

export const seedApprovedMedia = internalMutation({
  args: {
    items: v.array(
      v.object({
        minerSlug: v.string(),
        mediaType: vMediaType,
        sourceType: vSourceType,
        title: v.optional(v.string()),
        sourceUrl: v.string(),
        directMediaUrl: v.optional(v.string()),
        thumbnailUrl: v.optional(v.string()),
        creatorName: v.optional(v.string()),
        creatorUrl: v.optional(v.string()),
        license: v.optional(v.string()),
        licenseUrl: v.optional(v.string()),
        attribution: v.optional(v.string()),
        altText: v.optional(v.string()),
        caption: v.optional(v.string()),
        modelMatchEvidence: v.optional(v.string()),
      })
    ),
  },
  handler: async (ctx, { items }) => {
    let created = 0;
    for (const item of items) {
      const existing = await ctx.db
        .query("minerMedia")
        .withIndex("by_miner", (q) => q.eq("minerSlug", item.minerSlug))
        .collect();
      if (existing.some((row) => row.sourceUrl === item.sourceUrl)) continue;
      await ctx.db.insert("minerMedia", {
        ...item,
        consentStatus: "granted",
        usageStatus: "approved",
        retrievedAt: Date.now(),
        reviewedAt: Date.now(),
      });
      created += 1;
    }
    return { created, total: items.length };
  },
});

export const uploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    return await ctx.storage.generateUploadUrl();
  },
});

export const listForAdmin = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const rows = await ctx.db.query("minerMedia").order("desc").take(500);
    return await Promise.all(
      rows.map(async (row) => ({
        ...row,
        url: row.storageId ? await ctx.storage.getUrl(row.storageId) : row.directMediaUrl ?? undefined,
      }))
    );
  },
});

const mediaFields = {
  id: v.optional(v.id("minerMedia")),
  minerSlug: v.optional(v.string()),
  mediaType: vMediaType,
  sourceType: vSourceType,
  title: v.optional(v.string()),
  sourceUrl: v.string(),
  embedUrl: v.optional(v.string()),
  directMediaUrl: v.optional(v.string()),
  storageId: v.optional(v.id("_storage")),
  clearStorage: v.optional(v.boolean()),
  thumbnailUrl: v.optional(v.string()),
  creatorName: v.optional(v.string()),
  creatorUrl: v.optional(v.string()),
  publishedAt: v.optional(v.number()),
  license: v.optional(v.string()),
  licenseUrl: v.optional(v.string()),
  attribution: v.optional(v.string()),
  consentStatus: vConsentStatus,
  usageStatus: vUsageStatus,
  changesMade: v.optional(v.string()),
  altText: v.optional(v.string()),
  caption: v.optional(v.string()),
  modelMatchEvidence: v.optional(v.string()),
};

export const upsertMinerMedia = mutation({
  args: mediaFields,
  handler: async (ctx, args) => {
    const admin = await requireAdmin(ctx);
    const existing = args.id ? await ctx.db.get(args.id) : null;
    if (args.id && !existing) throw new ConvexError("Media not found.");
    const minerSlug = trimmed(args.minerSlug) ?? existing?.minerSlug;
    if (!minerSlug) throw new ConvexError("Choose a miner.");
    const miner = await ctx.db.query("miners").withIndex("by_slug", (q) => q.eq("slug", minerSlug)).unique();
    if (!miner) throw new ConvexError("Miner not found.");

    const patch: Partial<Doc<"minerMedia">> = {
      minerSlug,
      mediaType: args.mediaType,
      sourceType: args.sourceType,
      sourceUrl: trimmed(args.sourceUrl) ?? "",
      title: trimmed(args.title),
      embedUrl: trimmed(args.embedUrl) ?? (args.mediaType === "video" ? youtubeEmbedUrl(args.sourceUrl) ?? undefined : undefined),
      directMediaUrl: trimmed(args.directMediaUrl),
      thumbnailUrl: trimmed(args.thumbnailUrl),
      creatorName: trimmed(args.creatorName),
      creatorUrl: trimmed(args.creatorUrl),
      publishedAt: args.publishedAt,
      license: trimmed(args.license),
      licenseUrl: trimmed(args.licenseUrl),
      attribution: trimmed(args.attribution),
      consentStatus: args.consentStatus,
      usageStatus: args.usageStatus,
      changesMade: trimmed(args.changesMade),
      altText: trimmed(args.altText),
      caption: trimmed(args.caption),
      modelMatchEvidence: trimmed(args.modelMatchEvidence),
      reviewedAt: args.usageStatus === "approved" || args.usageStatus === "rejected" ? Date.now() : undefined,
      reviewedBy: args.usageStatus === "approved" || args.usageStatus === "rejected" ? admin._id : undefined,
    };
    if (args.clearStorage) patch.storageId = undefined;
    else if (args.storageId !== undefined) patch.storageId = args.storageId;

    if (existing) {
      await ctx.db.patch(existing._id, patch);
      return existing._id;
    }
    return await ctx.db.insert("minerMedia", {
      minerSlug,
      mediaType: args.mediaType,
      sourceType: args.sourceType,
      sourceUrl: trimmed(args.sourceUrl) ?? "",
      title: trimmed(args.title),
      embedUrl: trimmed(args.embedUrl) ?? (args.mediaType === "video" ? youtubeEmbedUrl(args.sourceUrl) ?? undefined : undefined),
      directMediaUrl: trimmed(args.directMediaUrl),
      storageId: args.storageId,
      thumbnailUrl: trimmed(args.thumbnailUrl),
      creatorName: trimmed(args.creatorName),
      creatorUrl: trimmed(args.creatorUrl),
      publishedAt: args.publishedAt,
      license: trimmed(args.license),
      licenseUrl: trimmed(args.licenseUrl),
      attribution: trimmed(args.attribution),
      consentStatus: args.consentStatus,
      usageStatus: args.usageStatus,
      changesMade: trimmed(args.changesMade),
      altText: trimmed(args.altText),
      caption: trimmed(args.caption),
      modelMatchEvidence: trimmed(args.modelMatchEvidence),
      retrievedAt: Date.now(),
      reviewedAt: args.usageStatus === "approved" || args.usageStatus === "rejected" ? Date.now() : undefined,
      reviewedBy: args.usageStatus === "approved" || args.usageStatus === "rejected" ? admin._id : undefined,
      createdBy: admin._id,
    });
  },
});

export const setMinerMediaStatus = mutation({
  args: {
    id: v.id("minerMedia"),
    usageStatus: vUsageStatus,
  },
  handler: async (ctx, { id, usageStatus }) => {
    const admin = await requireAdmin(ctx);
    await ctx.db.patch(id, { usageStatus, reviewedAt: Date.now(), reviewedBy: admin._id });
  },
});

export const deleteMinerMedia = mutation({
  args: { id: v.id("minerMedia") },
  handler: async (ctx, { id }) => {
    await requireAdmin(ctx);
    await ctx.db.delete(id);
  },
});

export const setVendorLogo = mutation({
  args: {
    vendorId: v.id("vendors"),
    clear: v.optional(v.boolean()),
    logoUrl: v.optional(v.string()),
    storageId: v.optional(v.id("_storage")),
    sourceUrl: v.optional(v.string()),
    sourceType: v.optional(vSourceType),
    license: v.optional(v.string()),
    licenseUrl: v.optional(v.string()),
    attribution: v.optional(v.string()),
    alt: v.optional(v.string()),
    consentStatus: v.optional(vConsentStatus),
    usageStatus: v.optional(vUsageStatus),
  },
  handler: async (ctx, args) => {
    const admin = await requireAdmin(ctx);
    const vendor = await ctx.db.get(args.vendorId);
    if (!vendor) throw new ConvexError("Vendor not found.");

    if (args.clear) {
      await ctx.db.patch(args.vendorId, {
        logoUrl: undefined,
        logoStorageId: undefined,
        logoSourceUrl: undefined,
        logoSourceType: undefined,
        logoLicense: undefined,
        logoLicenseUrl: undefined,
        logoAttribution: undefined,
        logoAlt: undefined,
        logoConsentStatus: undefined,
        logoUsageStatus: undefined,
        logoReviewedAt: undefined,
        logoReviewedBy: undefined,
      });
      return;
    }

    const usageStatus = args.usageStatus ?? vendor.logoUsageStatus ?? "candidate";
    await ctx.db.patch(args.vendorId, {
      logoUrl: trimmed(args.logoUrl),
      logoStorageId: args.storageId,
      logoSourceUrl: trimmed(args.sourceUrl),
      logoSourceType: args.sourceType,
      logoLicense: trimmed(args.license),
      logoLicenseUrl: trimmed(args.licenseUrl),
      logoAttribution: trimmed(args.attribution),
      logoAlt: trimmed(args.alt),
      logoConsentStatus: args.consentStatus ?? vendor.logoConsentStatus ?? "unknown",
      logoUsageStatus: usageStatus,
      logoReviewedAt: usageStatus === "approved" || usageStatus === "rejected" ? Date.now() : undefined,
      logoReviewedBy: usageStatus === "approved" || usageStatus === "rejected" ? admin._id : undefined,
    });
  },
});
