/* eslint-disable @next/next/no-img-element */
export default function VendorLogo({
  name,
  logoUrl,
  size = "md",
}: {
  name: string;
  logoUrl?: string;
  size?: "sm" | "md" | "lg";
}) {
  const box = size === "sm" ? "h-11 w-11 rounded-xl" : size === "lg" ? "h-16 w-16 rounded-2xl" : "h-14 w-14 rounded-2xl";
  const initials = name
    .split(" ")
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();

  return (
    <span className={`grid shrink-0 place-items-center overflow-hidden border border-line bg-white/[0.95] ${box}`} title={name} aria-label={name}>
      {logoUrl ? (
        <img src={logoUrl} alt="" className="h-full w-full object-contain p-1.5" loading="lazy" />
      ) : (
        <span className="grid h-full w-full place-items-center bg-panel-soft text-lg font-bold text-accent">{initials}</span>
      )}
    </span>
  );
}
