import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireAdmin, requireUser } from "./users";

function cleanUrl(raw: string) {
  try {
    const url = new URL(raw.trim());
    if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error("bad protocol");
    return url.toString();
  } catch {
    throw new ConvexError("Enter a full website address, starting with https://");
  }
}

const claimFields = {
  vendorSlug: v.string(),
  claimantName: v.string(),
  claimantEmail: v.string(),
  claimantRole: v.string(),
  companyName: v.string(),
  companyWebsite: v.string(),
  companyCountry: v.optional(v.string()),
  evidenceType: v.union(v.literal("email"), v.literal("domain"), v.literal("registry"), v.literal("letter"), v.literal("other")),
  evidenceUrl: v.optional(v.string()),
  evidenceNotes: v.optional(v.string()),
};

export const requestClaim = mutation({
  args: claimFields,
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const vendor = await ctx.db.query("vendors").withIndex("by_slug", (q) => q.eq("slug", args.vendorSlug)).unique();
    if (!vendor) throw new ConvexError("Company not found.");
    if (vendor.ownerId) throw new ConvexError("This company already has an owner.");
    if (args.claimantName.trim().length < 2 || args.claimantName.length > 80) throw new ConvexError("Enter your name.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(args.claimantEmail.trim())) throw new ConvexError("Enter a valid work email.");
    if (args.claimantRole.trim().length < 2 || args.claimantRole.length > 80) throw new ConvexError("Enter your role.");
    if (args.companyName.trim().length < 2 || args.companyName.length > 80) throw new ConvexError("Enter the company name.");
    if ((args.evidenceNotes ?? "").length > 1200) throw new ConvexError("Keep verification notes under 1,200 characters.");

    const existing = await ctx.db
      .query("vendorClaims")
      .withIndex("by_claimant", (q) => q.eq("claimantUserId", user._id))
      .collect();
    if (existing.some((claim) => claim.vendorId === vendor._id && claim.verificationStatus === "pending")) {
      throw new ConvexError("You already have a pending claim for this company.");
    }

    return await ctx.db.insert("vendorClaims", {
      vendorId: vendor._id,
      claimantUserId: user._id,
      claimantName: args.claimantName.trim(),
      claimantEmail: args.claimantEmail.trim(),
      claimantRole: args.claimantRole.trim(),
      companyName: args.companyName.trim(),
      companyWebsite: cleanUrl(args.companyWebsite),
      companyCountry: args.companyCountry?.trim(),
      evidenceType: args.evidenceType,
      evidenceUrl: args.evidenceUrl?.trim() ? cleanUrl(args.evidenceUrl) : undefined,
      evidenceNotes: args.evidenceNotes?.trim(),
      verificationStatus: "pending",
      createdAt: Date.now(),
    });
  },
});

export const mine = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    const claims = await ctx.db
      .query("vendorClaims")
      .withIndex("by_claimant", (q) => q.eq("claimantUserId", user._id))
      .order("desc")
      .take(50);
    const vendors = await Promise.all(claims.map((claim) => ctx.db.get(claim.vendorId)));
    return claims.map((claim, index) => ({
      ...claim,
      vendorName: vendors[index]?.name ?? "Unknown company",
      vendorSlug: vendors[index]?.slug ?? "",
    }));
  },
});

export const listForAdmin = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const claims = await ctx.db.query("vendorClaims").order("desc").take(200);
    const vendors = await Promise.all(claims.map((claim) => ctx.db.get(claim.vendorId)));
    return claims.map((claim, index) => ({
      ...claim,
      vendorName: vendors[index]?.name ?? "Unknown company",
      vendorSlug: vendors[index]?.slug ?? "",
      vendorOwnerId: vendors[index]?.ownerId,
    }));
  },
});

export const reviewClaim = mutation({
  args: {
    claimId: v.id("vendorClaims"),
    decision: v.union(v.literal("verified"), v.literal("rejected")),
    verificationMethod: v.optional(v.string()),
    rejectionReason: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const admin = await requireAdmin(ctx);
    const claim = await ctx.db.get(args.claimId);
    if (!claim) throw new ConvexError("Claim not found.");
    if (claim.verificationStatus !== "pending") throw new ConvexError("This claim was already reviewed.");

    const vendor = await ctx.db.get(claim.vendorId);
    if (!vendor) throw new ConvexError("Company not found.");
    if (args.decision === "verified") {
      if (vendor.ownerId) throw new ConvexError("This company already has an owner.");
      await ctx.db.patch(vendor._id, {
        ownerId: claim.claimantUserId,
        contactEmail: claim.claimantEmail,
        status: "approved",
        verified: true,
        verifiedAt: Date.now(),
        verificationMethod: args.verificationMethod?.trim() || claim.evidenceType,
        claimedAt: Date.now(),
      });
    }

    await ctx.db.patch(claim._id, {
      verificationStatus: args.decision,
      reviewedAt: Date.now(),
      reviewedBy: admin._id,
      verificationMethod: args.verificationMethod?.trim(),
      rejectionReason: args.rejectionReason?.trim(),
    });
  },
});
