import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

// Algorithms and units come from the data source (BackPoW), so they are open strings.
export const vAlgorithm = v.string();
export const vUnit = v.string();
export const vCooling = v.union(v.literal("Air"), v.literal("Hydro"), v.literal("Immersion"));
export const vCategory = v.union(v.literal("Industrial"), v.literal("Home"));
export const vTier = v.union(v.literal("Gold"), v.literal("Silver"), v.literal("Bronze"), v.literal("Free"));
export const vAvailability = v.union(v.literal("In stock"), v.literal("Pre-order"), v.literal("Out of stock"));
export const vCondition = v.union(v.literal("New"), v.literal("Refurbished"));
export const vMediaType = v.union(v.literal("image"), v.literal("video"));
export const vSourceType = v.union(
  v.literal("official"),
  v.literal("influencer"),
  v.literal("seller"),
  v.literal("licensed"),
  v.literal("first-party"),
  v.literal("unknown")
);
export const vUsageStatus = v.union(
  v.literal("candidate"),
  v.literal("needs-license"),
  v.literal("approved"),
  v.literal("rejected")
);
export const vConsentStatus = v.union(
  v.literal("unknown"),
  v.literal("requested"),
  v.literal("granted"),
  v.literal("rejected")
);

export default defineSchema({
  // App users. Credentials and sessions live in the Convex Auth components.
  users: defineTable({
    role: v.union(v.literal("seller"), v.literal("admin")),
    createdAt: v.number(),
  }),

  // ASIC miner catalog.
  miners: defineTable({
    slug: v.string(),
    manufacturer: v.string(),
    model: v.string(),
    algorithm: vAlgorithm,
    hashrate: v.number(),
    unit: vUnit,
    powerW: v.number(),
    cooling: vCooling,
    category: vCategory,
    release: v.optional(v.number()),
    refPrice: v.number(),
    active: v.boolean(),
    // BackPoW data: per-coin hashrate/power and the market price range.
    source: v.optional(v.union(v.literal("manual"), v.literal("backpow"))),
    backpowSlug: v.optional(v.string()),
    coins: v.optional(v.array(v.object({ coinId: v.string(), hashrateHs: v.number(), watts: v.number() }))),
    priceRange: v.optional(
      v.object({ min: v.number(), max: v.number(), median: v.number(), count: v.number(), condition: v.string(), estimated: v.boolean() })
    ),
    updatedAt: v.optional(v.number()),
  })
    .index("by_slug", ["slug"])
    .index("by_active", ["active"])
    .index("by_backpow", ["backpowSlug"]),

  // Coin network state from BackPoW (refreshed hourly): what every miner's income is computed from.
  coins: defineTable({
    coinId: v.string(),
    tag: v.string(),
    name: v.string(),
    algorithm: v.string(),
    nethashHs: v.number(),
    blockTimeSec: v.number(),
    blockReward: v.number(),
    priceUsd: v.number(),
    priceConfidence: v.optional(v.string()),
    marketCapUsd: v.optional(v.number()),
    volume24hUsd: v.optional(v.number()),
    history: v.array(v.object({ date: v.string(), priceUsd: v.number(), nethashHs: v.number() })),
    updatedAt: v.number(),
  }).index("by_coinId", ["coinId"]),

  // Companies selling miners. Sellers create and edit their own; admins approve them.
  vendors: defineTable({
    slug: v.string(),
    name: v.string(),
    country: v.string(),
    countryCode: v.string(),
    website: v.string(),
    about: v.string(),
    payments: v.array(v.string()),
    warrantyMonths: v.number(),
    hosting: v.boolean(),
    since: v.number(),
    replyMinutes: v.number(),
    rating: v.number(),
    reviews: v.number(),
    tier: vTier,
    status: v.union(v.literal("pending"), v.literal("approved"), v.literal("rejected")),
    verified: v.boolean(),
    sample: v.boolean(),
    ownerId: v.optional(v.id("users")),
    contactEmail: v.optional(v.string()),
    // Listing plan: 6 months free, then $100/month, cancel anytime.
    trialEndsAt: v.optional(v.number()),
    canceled: v.optional(v.boolean()),
    // Partner link to minerpicks.com, checked server-side.
    partnerLinkUrl: v.optional(v.string()),
    partnerLinkStatus: v.optional(v.union(v.literal("found"), v.literal("missing"), v.literal("error"))),
    partnerLinkNofollow: v.optional(v.boolean()),
    partnerLinkCheckedAt: v.optional(v.number()),
    partnerLinkMessage: v.optional(v.string()),
    companyType: v.optional(v.string()),
    logoUrl: v.optional(v.string()),
    logoStorageId: v.optional(v.id("_storage")),
    logoSourceUrl: v.optional(v.string()),
    logoSourceType: v.optional(vSourceType),
    logoLicense: v.optional(v.string()),
    logoLicenseUrl: v.optional(v.string()),
    logoAttribution: v.optional(v.string()),
    logoAlt: v.optional(v.string()),
    logoConsentStatus: v.optional(vConsentStatus),
    logoUsageStatus: v.optional(vUsageStatus),
    logoReviewedAt: v.optional(v.number()),
    logoReviewedBy: v.optional(v.id("users")),
    verifiedAt: v.optional(v.number()),
    verificationMethod: v.optional(v.string()),
    claimedAt: v.optional(v.number()),
    createdAt: v.number(),
  })
    .index("by_slug", ["slug"])
    .index("by_owner", ["ownerId"])
    .index("by_status", ["status"]),

  // A vendor's price for one miner.
  offers: defineTable({
    minerSlug: v.string(),
    vendorId: v.id("vendors"),
    price: v.number(),
    shipping: v.number(),
    condition: vCondition,
    availability: vAvailability,
    shipsFrom: v.string(),
    psuIncluded: v.boolean(),
    warrantyMonths: v.number(),
    updatedAt: v.number(),
    priceCurrency: v.optional(v.string()),
    priceSource: v.optional(v.string()),
    offerUrl: v.optional(v.string()),
    priceVerifiedAt: v.optional(v.number()),
    priceExpiresAt: v.optional(v.number()),
    notes: v.optional(v.string()),
  })
    .index("by_miner", ["minerSlug"])
    .index("by_vendor", ["vendorId"]),

  // Hourly network snapshots (difficulty, reward, price per coin): our own profit history.
  marketSnapshots: defineTable({
    takenAt: v.number(),
    btcUsd: v.number(),
    coins: v.array(
      v.object({
        tag: v.string(),
        nethashHs: v.number(),
        blockReward: v.number(),
        blockTimeSec: v.number(),
        priceUsd: v.number(),
      })
    ),
  }).index("by_takenAt", ["takenAt"]),


  // Lead capture, stored for the desk. Quote requests carry the miner and vendor.
  leads: defineTable({
    name: v.string(),
    email: v.string(),
    interest: v.string(),
    message: v.optional(v.string()),
    source: v.union(v.literal("form"), v.literal("chat"), v.literal("optional")),
    minerSlug: v.optional(v.string()),
    vendorSlug: v.optional(v.string()),
    createdAt: v.number(),
  }).index("by_email", ["email"]),

  unsubscribes: defineTable({
    email: v.string(),
    createdAt: v.number(),
  }).index("by_email", ["email"]),

  // Assistant conversations, one session per browser.
  chatMessages: defineTable({
    sessionId: v.string(),
    role: v.union(v.literal("user"), v.literal("assistant")),
    content: v.string(),
    createdAt: v.number(),
  }).index("by_session", ["sessionId"]),

  minerMedia: defineTable({
    minerSlug: v.string(),
    mediaType: vMediaType,
    sourceType: vSourceType,
    title: v.optional(v.string()),
    sourceUrl: v.string(),
    embedUrl: v.optional(v.string()),
    directMediaUrl: v.optional(v.string()),
    storageId: v.optional(v.id("_storage")),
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
    retrievedAt: v.number(),
    reviewedAt: v.optional(v.number()),
    reviewedBy: v.optional(v.id("users")),
    createdBy: v.optional(v.id("users")),
  })
    .index("by_miner", ["minerSlug"])
    .index("by_status", ["usageStatus"])
    .index("by_miner_status", ["minerSlug", "usageStatus"]),

  vendorClaims: defineTable({
    vendorId: v.id("vendors"),
    claimantUserId: v.id("users"),
    claimantName: v.string(),
    claimantEmail: v.string(),
    claimantRole: v.string(),
    companyName: v.string(),
    companyWebsite: v.string(),
    companyCountry: v.optional(v.string()),
    evidenceType: v.union(
      v.literal("email"),
      v.literal("domain"),
      v.literal("registry"),
      v.literal("letter"),
      v.literal("other")
    ),
    evidenceUrl: v.optional(v.string()),
    evidenceStorageId: v.optional(v.id("_storage")),
    evidenceNotes: v.optional(v.string()),
    verificationStatus: v.union(v.literal("pending"), v.literal("verified"), v.literal("rejected")),
    createdAt: v.number(),
    reviewedAt: v.optional(v.number()),
    reviewedBy: v.optional(v.id("users")),
    rejectionReason: v.optional(v.string()),
    verificationMethod: v.optional(v.string()),
  })
    .index("by_vendor", ["vendorId"])
    .index("by_claimant", ["claimantUserId"])
    .index("by_status", ["verificationStatus"]),

  asicProfitPages: defineTable({
    url: v.string(),
    lastmod: v.string(),
    pageHash: v.optional(v.string()),
    minerSlug: v.optional(v.string()),
    title: v.optional(v.string()),
    imageUrl: v.optional(v.string()),
    hashrate: v.optional(v.number()),
    unit: v.optional(v.string()),
    powerW: v.optional(v.number()),
    lowPrice: v.optional(v.number()),
    highPrice: v.optional(v.number()),
    offerCount: v.optional(v.number()),
    availability: v.optional(v.string()),
    offersLoaded: v.optional(v.boolean()),
    syncedAt: v.number(),
  })
    .index("by_url", ["url"])
    .index("by_miner", ["minerSlug"]),

  externalSnapshots: defineTable({
    source: v.string(),
    dataset: v.string(),
    data: v.any(),
    retrievedAt: v.number(),
  })
    .index("by_source", ["source"])
    .index("by_source_dataset", ["source", "dataset"]),
});
