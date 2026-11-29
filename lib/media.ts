export type MinerMedia = {
  id: string;
  minerSlug: string;
  mediaType: "image" | "video";
  sourceType: "official" | "influencer" | "seller" | "licensed" | "first-party" | "unknown";
  title?: string;
  sourceUrl: string;
  embedUrl?: string;
  url?: string;
  thumbnailUrl?: string;
  creatorName?: string;
  creatorUrl?: string;
  license?: string;
  licenseUrl?: string;
  attribution?: string;
  altText?: string;
  caption?: string;
  publishedAt?: number;
  retrievedAt: number;
};

export function youtubeEmbedUrl(raw: string): string | null {
  try {
    const url = new URL(raw);
    const host = url.hostname.replace(/^www\./, "");
    let id = "";

    if (host === "youtu.be") {
      id = url.pathname.slice(1).split("/")[0];
    } else if (host === "youtube.com" || host === "m.youtube.com") {
      const param = url.searchParams.get("v");
      if (param) id = param;
      else {
        const parts = url.pathname.split("/").filter(Boolean);
        const marker = parts.findIndex((part) => part === "embed" || part === "shorts" || part === "live");
        if (marker >= 0) id = parts[marker + 1] ?? "";
      }
    }

    return /^[A-Za-z0-9_-]{11}$/.test(id) ? `https://www.youtube.com/embed/${id}` : null;
  } catch {
    return null;
  }
}

export function safeHttpUrl(raw: string): string | null {
  try {
    const url = new URL(raw);
    return url.protocol === "http:" || url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}
