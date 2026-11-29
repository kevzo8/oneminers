import { v } from "convex/values";
import { internalAction, internalMutation, internalQuery } from "./_generated/server";
import { internal } from "./_generated/api";
import type { Doc } from "./_generated/dataModel";

const SITEMAP = "https://www.asicprofit.com/sitemap-en.xml";
const SITE = "https://www.asicprofit.com";
const USER_AGENT = "MinerPicksAsicProfitSync/1.0";

type PageEntry = { url: string; lastmod: string };

type ParsedPage = {
  url: string;
  lastmod: string;
  pageHash: string;
  minerSlug?: string;
  title?: string;
  imageUrl?: string;
  hashrate?: number;
  unit?: string;
  powerW?: number;
  lowPrice?: number;
  highPrice?: number;
  offerCount?: number;
  availability?: string;
  offers: AsicOffer[];
};

function hashText(text: string) {
  let value = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    value ^= text.charCodeAt(index);
    value = Math.imul(value, 16777619);
  }
  return (value >>> 0).toString(16);
}

function numeric(raw: unknown) {
  const value = Number(String(raw ?? "").replace(/[^0-9.]/g, ""));
  return Number.isFinite(value) ? value : undefined;
}

function slugFromImage(imageUrl: string | undefined) {
  if (!imageUrl) return undefined;
  const file = decodeURIComponent(imageUrl.split("/").pop() ?? "");
  return file
    .replace(/\.webp?$/i, "")
    .replace(/[_-]+/g, "-")
    .replace(/[^a-z0-9-]/gi, "")
    .toLowerCase() || undefined;
}

function availabilityFrom(value: unknown) {
  const text = String(value ?? "");
  if (text.includes("InStock")) return "In stock";
  if (text.includes("PreOrder")) return "Pre-order";
  if (text.includes("OutOfStock")) return "Out of stock";
  return undefined;
}

type AsicOffer = {
  vendorSlug: string;
  vendorName: string;
  vendorLogoUrl?: string;
  price: number;
  condition: "New" | "Refurbished";
  availability: "In stock" | "Pre-order" | "Out of stock";
  shipsFrom: string;
  countryCode: string;
  verified: boolean;
  offerUrl: string;
};

const COUNTRY_CODES: Record<string, string> = {
  "united states": "US",
  "usa": "US",
  "china": "CN",
  "hong kong": "HK",
  "germany": "DE",
  "united kingdom": "GB",
  "canada": "CA",
  "nigeria": "NG",
  "finland": "FI",
  "norway": "NO",
  "czechia": "CZ",
  "czech republic": "CZ",
  "paraguay": "PY",
  "uae": "AE",
  "dubai": "AE",
  "abu dhabi": "AE",
  "poland": "PL",
  "ukraine": "UA",
  "spain": "ES",
  "italy": "IT",
  "france": "FR",
  "australia": "AU",
  "singapore": "SG",
  "south korea": "KR",
  "japan": "JP",
  "india": "IN",
  "brazil": "BR",
  "mexico": "MX",
  "south africa": "ZA",
  "sweden": "SE",
  "switzerland": "CH",
  "netherlands": "NL",
  "argentina": "AR"
};

function decodeEntities(value: string) {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .trim();
}

function countryCode(country: string) {
  return COUNTRY_CODES[country.toLowerCase()] ?? "ZZ";
}

function absoluteUrl(value: string) {
  if (/^https?:\/\//i.test(value)) return value;
  return `${SITE}${value.startsWith("/") ? "" : "/"}${value}`;
}

function parseOffers(html: string): AsicOffer[] {
  const buyIndex = html.indexOf('id="buy"');
  if (buyIndex < 0) return [];
  const section = html.slice(buyIndex, buyIndex + 220000);
  const rows = [...section.matchAll(/<div class="op-row[^"]*" id="op-\d+"([^>]*)>([\s\S]*?)(?=<div class="op-row|<\/section>|$)/g)];
  const offers: AsicOffer[] = [];

  for (const row of rows) {
    const attrs = row[1];
    const body = row[2];
    const price = numeric(attrs.match(/data-price="([^"]+)"/)?.[1]);
    const vendorSlug = body.match(/href="\/vendors\/([^"]+)"/)?.[1];
    const vendorNameMatch = body.match(/href="\/vendors\/[^"]+"[^>]*>([^<]+)<\/a>/);
    const logo = body.match(/class="op-logo"[^>]*><img src="([^"]+)"/)?.[1];
    const shipsFrom = decodeEntities(body.match(/Ships from\s*([^<·]+)/)?.[1] ?? "");
    const go = body.match(/class="btn cta op-go" href="([^"]+)"/)?.[1];
    if (!price || !vendorSlug || !vendorNameMatch || !shipsFrom || !go) continue;

    const conditionRaw = attrs.match(/data-cond="([^"]+)"/)?.[1] ?? "new";
    const stockRaw = attrs.match(/data-stock="([^"]+)"/)?.[1] ?? "out_of_stock";
    offers.push({
      vendorSlug,
      vendorName: decodeEntities(vendorNameMatch[1]),
      vendorLogoUrl: logo ? absoluteUrl(logo) : undefined,
      price: Math.round(price * 100) / 100,
      condition: conditionRaw === "new" ? "New" : "Refurbished",
      availability: stockRaw === "in_stock" ? "In stock" : stockRaw.includes("pre") ? "Pre-order" : "Out of stock",
      shipsFrom,
      countryCode: countryCode(shipsFrom),
      verified: attrs.match(/data-ver="1"/) !== null,
      offerUrl: absoluteUrl(go)
    });
    if (offers.length >= 40) break;
  }
  return offers;
}

function parsePage(html: string, url: string, lastmod: string): ParsedPage | null {
  const match = html.match(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/i);
  if (!match) return null;

  let product: Record<string, unknown>;
  try {
    product = JSON.parse(match[1]);
  } catch {
    return null;
  }
  if (product["@type"] !== "Product") return null;

  const description = String(product.description ?? "");
  const hashrateMatch = description.match(/([\d,.]+)\s*(TH\/s|GH\/s|MH\/s|kH\/s|H\/s)/i);
  const powerMatch = description.match(/([\d,.]+)\s*W\b/i);
  const offers = (product.offers ?? {}) as Record<string, unknown>;
  const imageUrl = typeof product.image === "string" ? product.image : undefined;

  return {
    url,
    lastmod,
    pageHash: hashText(html),
    minerSlug: slugFromImage(imageUrl),
    title: typeof product.name === "string" ? product.name : undefined,
    imageUrl,
    hashrate: hashrateMatch ? numeric(hashrateMatch[1]) : undefined,
    unit: hashrateMatch ? hashrateMatch[2] : undefined,
    powerW: powerMatch ? numeric(powerMatch[1]) : undefined,
    lowPrice: numeric(offers.lowPrice),
    highPrice: numeric(offers.highPrice),
    offerCount: numeric(offers.offerCount),
    availability: availabilityFrom(offers.availability),
    offers: parseOffers(html)
  };
}

export const listPages = internalQuery({
  args: {},
  handler: async (ctx) => {
    return await ctx.db.query("asicProfitPages").take(2000);
  }
});

const asicOfferValidator = v.object({
  vendorSlug: v.string(),
  vendorName: v.string(),
  vendorLogoUrl: v.optional(v.string()),
  price: v.number(),
  condition: v.union(v.literal("New"), v.literal("Refurbished")),
  availability: v.union(v.literal("In stock"), v.literal("Pre-order"), v.literal("Out of stock")),
  shipsFrom: v.string(),
  countryCode: v.string(),
  verified: v.boolean(),
  offerUrl: v.string()
});

const pageValidator = v.object({
  url: v.string(),
  lastmod: v.string(),
  pageHash: v.string(),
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
  offers: v.array(asicOfferValidator),
  offersLoaded: v.optional(v.boolean())
});

export const applyPage = internalMutation({
  args: { page: pageValidator },
  handler: async (ctx, { page }) => {
    const { offers, ...pageFields } = page;
    const existing = await ctx.db
      .query("asicProfitPages")
      .withIndex("by_url", (q) => q.eq("url", page.url))
      .unique();
    if (existing) {
      await ctx.db.patch(existing._id, { ...pageFields, offersLoaded: offers.length > 0, syncedAt: Date.now() });
    } else {
      await ctx.db.insert("asicProfitPages", { ...pageFields, offersLoaded: offers.length > 0, syncedAt: Date.now() });
    }

    if (!page.minerSlug) return;

    if (page.imageUrl) {
      const title = page.title || page.minerSlug;
      const mediaFields = {
        minerSlug: page.minerSlug,
        mediaType: "image" as const,
        sourceType: "first-party" as const,
        title,
        sourceUrl: page.url,
        directMediaUrl: page.imageUrl,
        thumbnailUrl: page.imageUrl,
        creatorName: "AsicProfit",
        creatorUrl: SITE,
        license: "First-party MinerPicks source",
        attribution: "AsicProfit",
        consentStatus: "granted" as const,
        usageStatus: "approved" as const,
        altText: `${title} ASIC miner`,
        caption: undefined,
        modelMatchEvidence: "Image is the product image in the Product JSON-LD on the exact AsicProfit miner page.",
        changesMade: "none",
        retrievedAt: Date.now(),
        reviewedAt: Date.now()
      };

      const mediaRows = await ctx.db
        .query("minerMedia")
        .withIndex("by_miner", (q) => q.eq("minerSlug", page.minerSlug!))
        .collect();
      const current = mediaRows.find((row) => row.sourceUrl === page.url);
      if (current) await ctx.db.patch(current._id, mediaFields);
      else await ctx.db.insert("minerMedia", mediaFields);
    }

    for (const offer of offers) {
      let vendor = await ctx.db.query("vendors").withIndex("by_slug", (q) => q.eq("slug", offer.vendorSlug)).unique();
      if (vendor?.ownerId) continue;
      const vendorFields = {
        slug: offer.vendorSlug,
        name: offer.vendorName,
        country: offer.shipsFrom,
        countryCode: offer.countryCode,
        website: `${SITE}/vendors/${offer.vendorSlug}`,
        about: "Vendor listed on AsicProfit.",
        payments: [] as string[],
        warrantyMonths: 0,
        hosting: false,
        since: new Date().getFullYear(),
        replyMinutes: 0,
        rating: 0,
        reviews: 0,
        tier: "Free" as const,
        status: "approved" as const,
        verified: offer.verified,
        verifiedAt: offer.verified ? Date.now() : undefined,
        verificationMethod: "AsicProfit first-party listing",
        sample: false,
        companyType: "reseller",
        logoUrl: offer.vendorLogoUrl,
        logoSourceUrl: `${SITE}/vendors/${offer.vendorSlug}`,
        logoSourceType: "first-party" as const,
        logoLicense: "First-party MinerPicks source",
        logoAttribution: "AsicProfit",
        logoAlt: offer.vendorName,
        logoConsentStatus: "granted" as const,
        logoUsageStatus: "approved" as const,
        logoReviewedAt: Date.now()
      };
      if (vendor) {
        await ctx.db.patch(vendor._id, vendorFields);
      } else {
        const vendorId = await ctx.db.insert("vendors", { ...vendorFields, createdAt: Date.now() });
        vendor = await ctx.db.get(vendorId);
      }
      if (!vendor) continue;

      const offerFields = {
        minerSlug: page.minerSlug,
        vendorId: vendor._id,
        price: offer.price,
        shipping: 0,
        condition: offer.condition,
        availability: offer.availability,
        shipsFrom: offer.countryCode,
        psuIncluded: false,
        warrantyMonths: 0,
        updatedAt: Date.now(),
        priceCurrency: "USD",
        priceSource: "AsicProfit",
        offerUrl: offer.offerUrl,
        priceVerifiedAt: Date.now(),
        notes: "Shipping, PSU and warranty details are not listed by the source."
      };
      const existingOffer = await ctx.db
        .query("offers")
        .withIndex("by_vendor", (q) => q.eq("vendorId", vendor!._id))
        .collect()
        .then((rows) => rows.find((row) => row.minerSlug === page.minerSlug));
      if (existingOffer) await ctx.db.patch(existingOffer._id, offerFields);
      else await ctx.db.insert("offers", offerFields);
    }
  }
});

export const sync = internalAction({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, { limit }): Promise<{ scanned: number; changed: number; processed: number; failed: number }> => {
    const xml = await fetch(SITEMAP, { headers: { "User-Agent": USER_AGENT } }).then((response) => response.text());
    const entries: PageEntry[] = [...xml.matchAll(/<url>[\s\S]*?<loc>([^<]+)<\/loc>[\s\S]*?<lastmod>([^<]+)<\/lastmod>[\s\S]*?<\/url>/g)].map(
      (match) => ({ url: match[1], lastmod: match[2] })
    );
    const minerEntries = entries.filter((entry) => /^https:\/\/www\.asicprofit\.com\/miners\/[^/]+\/[^/]+\/?$/.test(entry.url));
    const pages: Doc<"asicProfitPages">[] = await ctx.runQuery(internal.asicprofit.listPages, {});
    const byUrl = new Map<string, Doc<"asicProfitPages">>(pages.map((page) => [page.url, page]));
    const changed: PageEntry[] = minerEntries.filter((entry) => {
      const current = byUrl.get(entry.url);
      return !current || current.lastmod !== entry.lastmod || !current.imageUrl || !current.pageHash || !current.offersLoaded;
    });
    changed.sort((a, b) => b.lastmod.localeCompare(a.lastmod));

    const batch = changed.slice(0, Math.min(Math.max(limit ?? 80, 1), 500));
    let processed = 0;
    let failed = 0;
    for (const entry of batch) {
      try {
        const html = await fetch(entry.url, { headers: { "User-Agent": USER_AGENT } }).then((response) => response.text());
        const page = parsePage(html, entry.url, entry.lastmod);
        if (!page) {
          failed += 1;
          continue;
        }
        await ctx.runMutation(internal.asicprofit.applyPage, { page });
        processed += 1;
      } catch {
        failed += 1;
      }
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    return { scanned: minerEntries.length, changed: changed.length, processed, failed };
  }
});
