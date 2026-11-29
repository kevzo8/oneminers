"use client";

import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { Check, ExternalLink, ShieldCheck, X } from "lucide-react";
import { ConvexError } from "convex/values";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";

function errorText(err: unknown) {
  if (err instanceof ConvexError) return typeof err.data === "string" ? err.data : JSON.stringify(err.data);
  const message = err instanceof Error ? err.message : String(err);
  return message.replace(/^\[.*?\]\s*/, "").replace(/^Uncaught Error:\s*/, "").split("\n")[0].replace(/\s+at .*$/, "");
}

type Claim = {
  _id: Id<"vendorClaims">;
  vendorName: string;
  vendorSlug: string;
  claimantName: string;
  claimantEmail: string;
  claimantRole: string;
  companyName: string;
  companyWebsite: string;
  evidenceType: string;
  evidenceUrl?: string;
  evidenceNotes?: string;
  verificationStatus: "pending" | "verified" | "rejected";
  createdAt: number;
  verificationMethod?: string;
  rejectionReason?: string;
  vendorOwnerId?: string;
};

export default function ClaimsSection() {
  const claims = useQuery(api.claims.listForAdmin);
  const rows = (claims ?? []) as Claim[];
  const pending = rows.filter((claim) => claim.verificationStatus === "pending");

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold text-ink">Company claims</h2>
          <p className="text-sm text-muted">{pending.length} awaiting review</p>
        </div>
      </div>
      {rows.length === 0 ? (
        <div className="surface rounded-2xl p-5 text-sm text-muted">No company claims yet.</div>
      ) : (
        <div className="space-y-3">
          {rows.map((claim) => (
            <ClaimRow key={claim._id} claim={claim} />
          ))}
        </div>
      )}
    </section>
  );
}

function ClaimRow({ claim }: { claim: Claim }) {
  const review = useMutation(api.claims.reviewClaim);
  const [method, setMethod] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const pending = claim.verificationStatus === "pending";

  async function decide(decision: "verified" | "rejected") {
    setBusy(true);
    setError("");
    try {
      await review({ claimId: claim._id, decision, verificationMethod: method, rejectionReason: reason });
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="surface rounded-2xl p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-aqua" />
            <span className="text-sm font-bold text-ink">{claim.companyName}</span>
            <span className="rounded-full border border-line px-2 py-0.5 text-xs uppercase tracking-[0.1em] text-muted">{claim.verificationStatus}</span>
          </div>
          <p className="mt-1 text-xs text-muted">
            Claimed by {claim.claimantName} · {claim.claimantRole} · {claim.claimantEmail}
          </p>
          <a href={claim.companyWebsite} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex items-center gap-1 text-xs text-aqua underline hover:text-accent">
            {claim.companyWebsite} <ExternalLink className="h-3 w-3" />
          </a>
        </div>
        {claim.evidenceUrl ? (
          <a href={claim.evidenceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs underline hover:text-ink">
            Evidence <ExternalLink className="h-3 w-3" />
          </a>
        ) : null}
      </div>
      <p className="mt-2 text-xs text-muted">
        Evidence type: {claim.evidenceType}
        {claim.evidenceNotes ? ` · ${claim.evidenceNotes}` : ""}
      </p>
      {claim.verificationMethod ? <p className="mt-1 text-xs text-accent">Verified via {claim.verificationMethod}</p> : null}
      {claim.rejectionReason ? <p className="mt-1 text-xs text-amber">Rejected: {claim.rejectionReason}</p> : null}
      {error ? <p className="mt-1 text-xs text-red-300">{error}</p> : null}
      {pending ? (
        <div className="mt-3 flex flex-wrap gap-2">
          <input value={method} onChange={(event) => setMethod(event.target.value)} placeholder="Verification method" className="input max-w-xs py-2 text-xs" aria-label="Verification method" />
          <input value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Rejection reason" className="input max-w-xs py-2 text-xs" aria-label="Rejection reason" />
          <button type="button" disabled={busy} onClick={() => void decide("verified")} className="btn-primary px-3 py-2 text-xs disabled:opacity-60">
            <Check className="h-3.5 w-3.5" /> Approve
          </button>
          <button type="button" disabled={busy} onClick={() => void decide("rejected")} className="btn-ghost px-3 py-2 text-xs disabled:opacity-60">
            <X className="h-3.5 w-3.5" /> Reject
          </button>
        </div>
      ) : null}
    </div>
  );
}
