/* eslint-disable @next/next/no-img-element */
import { youtubeEmbedUrl, type MinerMedia } from "@/lib/media";

function VideoCard({ item }: { item: MinerMedia }) {
  const embed = item.embedUrl ?? youtubeEmbedUrl(item.sourceUrl);
  if (!embed) return null;
  return (
    <div className="surface overflow-hidden rounded-2xl">
      <div className="aspect-video w-full">
        <iframe
          src={embed}
          title={item.title || item.sourceType}
          loading="lazy"
          allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          className="h-full w-full border-0"
        />
      </div>
      <div className="p-3">
        <div className="text-sm font-semibold text-ink">{item.title || "Video"}</div>
      </div>
    </div>
  );
}

export default function MinerMediaGallery({
  media,
  fullName,
  hero = false,
}: {
  media: MinerMedia[];
  fullName: string;
  hero?: boolean;
}) {
  const images = media.filter((item) => item.mediaType === "image" && item.url);
  const officialVideos = media.filter((item) => item.mediaType === "video" && item.sourceType === "official");
  const influencerVideos = media.filter((item) => item.mediaType === "video" && item.sourceType !== "official");

  if (hero) {
    const item = images[0];
    if (!item) return null;
    return (
      <figure className="mb-5">
        <span className="block overflow-hidden rounded-2xl border border-line bg-white/[0.95]">
          <img
            src={item.url}
            alt={item.altText || `${fullName} ASIC miner`}
            className="h-64 w-full object-contain sm:h-96"
            loading="eager"
          />
        </span>
      </figure>
    );
  }

  if (!images.length && !officialVideos.length && !influencerVideos.length) return null;

  return (
    <section className="space-y-4">
      {images.length ? (
        <div>
          <h2 className="mb-3 text-lg font-bold text-ink">Product photo</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {images.slice(0, 4).map((item) => (
              <figure key={item.id} className="surface rounded-2xl p-3">
                <img
                  src={item.url}
                  alt={item.altText || `${fullName} ASIC miner`}
                  className="h-56 w-full rounded-xl bg-white/[0.95] object-contain"
                  loading="lazy"
                />
              </figure>
            ))}
          </div>
        </div>
      ) : null}

      {officialVideos.length ? (
        <div>
          <h2 className="mb-3 text-lg font-bold text-ink">Official video</h2>
          <div className="grid gap-3 lg:grid-cols-2">
            {officialVideos.slice(0, 4).map((item) => (
              <VideoCard key={item.id} item={item} />
            ))}
          </div>
        </div>
      ) : null}

      {influencerVideos.length ? (
        <div>
          <h2 className="mb-3 text-lg font-bold text-ink">Reviews and influencer videos</h2>
          <p className="mb-3 text-sm text-muted">These videos are from independent creators and are not official manufacturer material.</p>
          <div className="grid gap-3 lg:grid-cols-2">
            {influencerVideos.slice(0, 6).map((item) => (
              <VideoCard key={item.id} item={item} />
            ))}
          </div>
        </div>
      ) : null}
    </section>
  );
}
