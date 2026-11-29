"use client";

import { useMemo, useRef, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { Check, ExternalLink, ImagePlus, Loader2, Plus, Save, Trash2, Upload, X } from "lucide-react";
import { ConvexError } from "convex/values";
import { api } from "@/convex/_generated/api";
import type { Doc, Id } from "@/convex/_generated/dataModel";
import SearchSelect from "../directory/SearchSelect";

type MediaType = "image" | "video";
type SourceType = "official" | "influencer" | "seller" | "licensed" | "first-party" | "unknown";
type UsageStatus = "candidate" | "needs-license" | "approved" | "rejected";
type ConsentStatus = "unknown" | "requested" | "granted" | "rejected";

type VendorRow = Doc<"vendors"> & { offerCount: number };

const EMPTY = {
  id: "",
  minerSlug: "",
  mediaType: "image" as MediaType,
  sourceType: "official" as SourceType,
  title: "",
  sourceUrl: "",
  embedUrl: "",
  directMediaUrl: "",
  thumbnailUrl: "",
  creatorName: "",
  creatorUrl: "",
  license: "",
  licenseUrl: "",
  attribution: "",
  consentStatus: "unknown" as ConsentStatus,
  usageStatus: "candidate" as UsageStatus,
  changesMade: "",
  altText: "",
  caption: "",
  modelMatchEvidence: "",
};

function errorText(err: unknown) {
  if (err instanceof ConvexError) return typeof err.data === "string" ? err.data : JSON.stringify(err.data);
  const message = err instanceof Error ? err.message : String(err);
  return message.replace(/^\[.*?\]\s*/, "").replace(/^Uncaught Error:\s*/, "").split("\n")[0].replace(/\s+at .*$/, "");
}

export default function MediaSection({ miners, vendors }: { miners: Doc<"miners">[]; vendors: VendorRow[] }) {
  const rows = useQuery(api.media.listForAdmin);
  const upsert = useMutation(api.media.upsertMinerMedia);
  const setStatus = useMutation(api.media.setMinerMediaStatus);
  const remove = useMutation(api.media.deleteMinerMedia);
  const generateUploadUrl = useMutation(api.media.uploadUrl);
  const setVendorLogo = useMutation(api.media.setVendorLogo);
  const fileRef = useRef<HTMLInputElement>(null);
  const logoFileRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState(EMPTY);
  const [storageId, setStorageId] = useState<Id<"_storage"> | undefined>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [vendorId, setVendorId] = useState("");
  const [logo, setLogo] = useState({ sourceUrl: "", license: "", attribution: "", alt: "", usageStatus: "candidate" as UsageStatus });
  const [logoStorageId, setLogoStorageId] = useState<Id<"_storage"> | undefined>();

  const minerOptions = useMemo(
    () => miners.map((miner) => ({ value: miner.slug, label: `${miner.manufacturer} ${miner.model}` })),
    [miners]
  );
  const vendorOptions = useMemo(() => vendors.map((vendor) => ({ value: vendor._id, label: vendor.name })), [vendors]);

  async function upload(file: File) {
    const url = await generateUploadUrl({});
    const response = await fetch(url, { method: "PUT", body: file, headers: { "Content-Type": file.type } });
    if (!response.ok) throw new Error("Upload failed.");
    const id = response.headers.get("x-convex-storage-id");
    if (!id) throw new Error("Upload did not return a storage id.");
    return id as Id<"_storage">;
  }

  function reset() {
    setForm(EMPTY);
    setStorageId(undefined);
    setError("");
  }

  function edit(row: Doc<"minerMedia">) {
    setForm({
      id: row._id,
      minerSlug: row.minerSlug,
      mediaType: row.mediaType,
      sourceType: row.sourceType,
      title: row.title ?? "",
      sourceUrl: row.sourceUrl,
      embedUrl: row.embedUrl ?? "",
      directMediaUrl: row.directMediaUrl ?? "",
      thumbnailUrl: row.thumbnailUrl ?? "",
      creatorName: row.creatorName ?? "",
      creatorUrl: row.creatorUrl ?? "",
      license: row.license ?? "",
      licenseUrl: row.licenseUrl ?? "",
      attribution: row.attribution ?? "",
      consentStatus: row.consentStatus,
      usageStatus: row.usageStatus,
      changesMade: row.changesMade ?? "",
      altText: row.altText ?? "",
      caption: row.caption ?? "",
      modelMatchEvidence: row.modelMatchEvidence ?? "",
    });
    setStorageId(row.storageId);
    setError("");
    window.scrollTo({ top: document.getElementById("media-form")?.offsetTop ?? 0, behavior: "smooth" });
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await upsert({
        id: form.id ? (form.id as Id<"minerMedia">) : undefined,
        minerSlug: form.minerSlug,
        mediaType: form.mediaType,
        sourceType: form.sourceType,
        title: form.title,
        sourceUrl: form.sourceUrl,
        embedUrl: form.embedUrl,
        directMediaUrl: form.directMediaUrl,
        storageId,
        clearStorage: Boolean(form.id && !storageId),
        thumbnailUrl: form.thumbnailUrl,
        creatorName: form.creatorName,
        creatorUrl: form.creatorUrl,
        license: form.license,
        licenseUrl: form.licenseUrl,
        attribution: form.attribution,
        consentStatus: form.consentStatus,
        usageStatus: form.usageStatus,
        changesMade: form.changesMade,
        altText: form.altText,
        caption: form.caption,
        modelMatchEvidence: form.modelMatchEvidence,
      });
      reset();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  const text = (key: keyof typeof EMPTY, label: string, type = "text") => (
    <label className="block">
      <span className="text-xs font-semibold uppercase tracking-[0.1em] text-muted">{label}</span>
      <input
        type={type}
        value={String(form[key])}
        onChange={(event) => setForm({ ...form, [key]: event.target.value })}
        className="input mt-1 py-2 text-sm"
      />
    </label>
  );

  return (
    <section id="media-form" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold text-ink">Miner media</h2>
          <p className="text-sm text-muted">Approve exact-model photos, official videos and influencer embeds.</p>
        </div>
        <button type="button" onClick={reset} className="btn-ghost px-3 py-2 text-xs">
          <Plus className="h-3.5 w-3.5" /> New
        </button>
      </div>
      {error ? <p className="text-xs text-red-300">{error}</p> : null}

      <form onSubmit={save} className="surface grid gap-3 rounded-2xl p-5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="block">
          <span className="text-xs font-semibold uppercase tracking-[0.1em] text-muted">Miner</span>
          <SearchSelect
            value={form.minerSlug}
            options={[{ value: "", label: "Choose…" }, ...minerOptions]}
            onChange={(value) => setForm({ ...form, minerSlug: value })}
            label="Miner"
            className="mt-1 w-full"
          />
        </div>
        <div className="block">
          <span className="text-xs font-semibold uppercase tracking-[0.1em] text-muted">Media type</span>
          <SearchSelect
            value={form.mediaType}
            options={["image", "video"] as const}
            onChange={(value) => setForm({ ...form, mediaType: value })}
            label="Media type"
            className="mt-1 w-full"
          />
        </div>
        <div className="block">
          <span className="text-xs font-semibold uppercase tracking-[0.1em] text-muted">Source type</span>
          <SearchSelect
            value={form.sourceType}
            options={["official", "influencer", "seller", "licensed", "first-party", "unknown"] as const}
            onChange={(value) => setForm({ ...form, sourceType: value })}
            label="Source type"
            className="mt-1 w-full"
          />
        </div>
        <div className="block">
          <span className="text-xs font-semibold uppercase tracking-[0.1em] text-muted">Status</span>
          <SearchSelect
            value={form.usageStatus}
            options={["candidate", "needs-license", "approved", "rejected"] as const}
            onChange={(value) => setForm({ ...form, usageStatus: value })}
            label="Status"
            className="mt-1 w-full"
          />
        </div>
        {text("title", "Title")}
        {text("sourceUrl", "Source URL", "url")}
        {text("embedUrl", "Embed URL (optional)", "url")}
        {text("directMediaUrl", "Direct media URL (optional)", "url")}
        {text("creatorName", "Creator / channel")}
        {text("creatorUrl", "Creator URL", "url")}
        {text("license", "License")}
        {text("licenseUrl", "License URL", "url")}
        {text("attribution", "Attribution")}
        {text("altText", "Alt text")}
        {text("caption", "Caption")}
        {text("changesMade", "Changes made")}
        {text("modelMatchEvidence", "Exact-model evidence")}
        <div className="block">
          <span className="text-xs font-semibold uppercase tracking-[0.1em] text-muted">Consent</span>
          <SearchSelect
            value={form.consentStatus}
            options={["unknown", "requested", "granted", "rejected"] as const}
            onChange={(value) => setForm({ ...form, consentStatus: value })}
            label="Consent"
            className="mt-1 w-full"
          />
        </div>
        <div className="flex items-end gap-2">
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/avif"
            className="hidden"
            aria-label="Upload product image"
            onChange={async (event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              try {
                setStorageId(await upload(file));
                setError("");
              } catch (err) {
                setError(errorText(err));
              } finally {
                event.target.value = "";
              }
            }}
          />
          <button type="button" onClick={() => fileRef.current?.click()} className="btn-ghost px-3 py-2 text-xs">
            <Upload className="h-3.5 w-3.5" /> {storageId ? "Replace image" : "Upload image"}
          </button>
        </div>
        <div className="flex items-end gap-3 sm:col-span-2 lg:col-span-4">
          <button type="submit" disabled={busy || !form.minerSlug || !form.sourceUrl} className="btn-primary px-5 py-2 text-sm disabled:opacity-60">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save media
          </button>
        </div>
      </form>

      <div className="surface overflow-x-auto rounded-2xl">
        <table className="w-full min-w-[900px] text-left">
          <thead>
            <tr className="border-b border-line text-xs uppercase tracking-[0.1em] text-muted">
              <th className="px-4 py-3 font-semibold">Miner</th>
              <th className="px-4 py-3 font-semibold">Media</th>
              <th className="px-4 py-3 font-semibold">Source</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {(rows ?? []).map((row) => (
              <tr key={row._id} className="border-b border-line/60 last:border-0">
                <td className="px-4 py-3 text-xs text-ink">{row.minerSlug}</td>
                <td className="px-4 py-3 text-xs text-muted">
                  <span className="inline-flex items-center gap-1">
                    {row.mediaType === "image" ? <ImagePlus className="h-3.5 w-3.5" /> : <VideoIcon />}
                    {row.mediaType} · {row.sourceType}
                  </span>
                  {row.title ? <span className="mt-1 block text-ink">{row.title}</span> : null}
                </td>
                <td className="px-4 py-3 text-xs">
                  <a href={row.sourceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 underline hover:text-ink">
                    Source <ExternalLink className="h-3 w-3" />
                  </a>
                </td>
                <td className="px-4 py-3 text-xs">{row.usageStatus}</td>
                <td className="whitespace-nowrap px-4 py-3 text-right">
                  {row.usageStatus !== "approved" ? (
                    <button type="button" onClick={() => void setStatus({ id: row._id, usageStatus: "approved" })} className="inline-grid h-8 w-8 place-items-center rounded-full text-accent hover:bg-panel-soft" aria-label="Approve">
                      <Check className="h-4 w-4" />
                    </button>
                  ) : null}
                  {row.usageStatus !== "rejected" ? (
                    <button type="button" onClick={() => void setStatus({ id: row._id, usageStatus: "rejected" })} className="inline-grid h-8 w-8 place-items-center rounded-full text-amber hover:bg-panel-soft" aria-label="Reject">
                      <X className="h-4 w-4" />
                    </button>
                  ) : null}
                  <button type="button" onClick={() => edit(row)} className="px-2 text-xs font-semibold text-aqua hover:text-accent">Edit</button>
                  <button
                    type="button"
                    onClick={async () => {
                      if (window.confirm("Delete this media entry?")) await remove({ id: row._id });
                    }}
                    className="inline-grid h-8 w-8 place-items-center rounded-full text-muted hover:bg-panel-soft hover:text-red-300"
                    aria-label="Delete"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="surface grid gap-3 rounded-2xl p-5 sm:grid-cols-2 lg:grid-cols-5">
        <div className="block lg:col-span-2">
          <span className="text-xs font-semibold uppercase tracking-[0.1em] text-muted">Company</span>
          <SearchSelect
            value={vendorId}
            options={[{ value: "", label: "Choose…" }, ...vendorOptions]}
            onChange={setVendorId}
            label="Company"
            className="mt-1 w-full"
          />
        </div>
        {(
          [
            ["sourceUrl", "Logo source URL"],
            ["license", "License"],
            ["attribution", "Attribution"],
            ["alt", "Alt text"],
          ] as const
        ).map(([key, label]) => (
          <label className="block" key={key}>
            <span className="text-xs font-semibold uppercase tracking-[0.1em] text-muted">{label}</span>
            <input
              value={logo[key]}
              onChange={(event) => setLogo({ ...logo, [key]: event.target.value })}
              className="input mt-1 py-2 text-sm"
            />
          </label>
        ))}
        <div className="block">
          <span className="text-xs font-semibold uppercase tracking-[0.1em] text-muted">Logo status</span>
          <SearchSelect
            value={logo.usageStatus}
            options={["candidate", "needs-license", "approved", "rejected"] as const}
            onChange={(value) => setLogo({ ...logo, usageStatus: value })}
            label="Logo status"
            className="mt-1 w-full"
          />
        </div>
        <div className="flex flex-wrap items-end gap-2 lg:col-span-5">
          <input
            ref={logoFileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/avif"
            className="hidden"
            aria-label="Upload company logo"
            onChange={async (event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              try {
                setLogoStorageId(await upload(file));
                setError("");
              } catch (err) {
                setError(errorText(err));
              } finally {
                event.target.value = "";
              }
            }}
          />
          <button type="button" onClick={() => logoFileRef.current?.click()} className="btn-ghost px-3 py-2 text-xs">
            <Upload className="h-3.5 w-3.5" /> {logoStorageId ? "Replace logo" : "Upload logo"}
          </button>
          <button
            type="button"
            disabled={!vendorId}
            onClick={async () => {
              try {
                await setVendorLogo({
                  vendorId: vendorId as Id<"vendors">,
                  logoUrl: logo.sourceUrl,
                  storageId: logoStorageId,
                  sourceUrl: logo.sourceUrl,
                  license: logo.license,
                  attribution: logo.attribution,
                  alt: logo.alt,
                  usageStatus: logo.usageStatus,
                });
                setError("");
              } catch (err) {
                setError(errorText(err));
              }
            }}
            className="btn-primary px-4 py-2 text-xs disabled:opacity-60"
          >
            <Save className="h-3.5 w-3.5" /> Save logo
          </button>
          <button
            type="button"
            disabled={!vendorId}
            onClick={async () => {
              if (!window.confirm("Remove this company logo?")) return;
              await setVendorLogo({ vendorId: vendorId as Id<"vendors">, clear: true });
            }}
            className="btn-ghost px-4 py-2 text-xs disabled:opacity-60"
          >
            <Trash2 className="h-3.5 w-3.5" /> Remove logo
          </button>
        </div>
      </div>
    </section>
  );
}

function VideoIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m10 9 5 3-5 3z" />
    </svg>
  );
}
