"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Copy,
  Check,
  ThumbsUp,
  ThumbsDown,
  ShieldCheck,
  Building2,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card";
import { Textarea } from "@/components/ui/Field";
import { Skeleton } from "@/components/ui/Skeleton";
import { naira } from "@/lib/utils";
import type { VaultSnapshot } from "@/lib/types";

interface SharePayload {
  headline: string;
  itemCode: string | null;
  snapshot: VaultSnapshot | null;
}

interface ShareViewProps {
  id: string;
}

const PLATFORMS = [
  { key: "linkedin", label: "LinkedIn" },
  { key: "instagram", label: "Instagram" },
  { key: "facebook", label: "Facebook" },
  { key: "whatsappStatus", label: "WhatsApp Status" },
] as const;

async function loadShare(id: string, token: string): Promise<SharePayload> {
  try {
    const res = await fetch(`/api/share/${id}?token=${encodeURIComponent(token)}`);
    if (res.ok) return (await res.json()) as SharePayload;
  } catch {
    /* fall through to local fallback */
  }
  const raw = window.localStorage.getItem(`vanniejay_share_${id}`);
  if (!raw) throw new Error("This share link could not be loaded.");
  const parsed = JSON.parse(raw) as SharePayload & { expiresAt?: number };
  if (parsed.expiresAt && Date.now() > parsed.expiresAt) {
    throw new Error("This share link has expired.");
  }
  return parsed;
}

export function ShareView({ id }: ShareViewProps) {
  const params = useSearchParams();
  const token = params.get("token") ?? "";

  const [payload, setPayload] = useState<SharePayload | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState<string>("");
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState<"approved" | "request-changes" | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    loadShare(id, token)
      .then((data) => {
        if (!active) return;
        setPayload(data);
        setStatus("ready");
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Something went wrong.");
        setStatus("error");
      });
    return () => {
      active = false;
    };
  }, [id, token]);

  async function submit(decision: "approved" | "request-changes") {
    setSubmitting(decision);
    try {
      const res = await fetch(`/api/share/${id}/feedback?token=${encodeURIComponent(token)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision, comment }),
      });
      if (!res.ok && res.status !== 404) {
        throw new Error("Could not submit feedback.");
      }
      if (res.status === 404) {
        window.localStorage.setItem(
          `vanniejay_feedback_${id}`,
          JSON.stringify({ decision, comment, submittedAt: Date.now() }),
        );
      }
      setSubmitted(true);
    } catch {
      /* treat as failure */
    } finally {
      setSubmitting(null);
    }
  }

  const copy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      setTimeout(() => setCopied(null), 1600);
    } catch {
      /* ignore */
    }
  };

  const listing = payload?.snapshot?.listing;
  const marketing = payload?.snapshot?.marketing;

  return (
    <div className="min-h-dvh bg-ink-0">
      <header className="flex h-16 items-center justify-between border-b border-ink-200 px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gold-500 text-sm font-bold text-ink-0">
            VJ
          </div>
          <span className="text-sm font-semibold tracking-tight text-ink-800">
            VannieJay Content Studio
          </span>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-ink-200 bg-ink-100 px-3 py-1 text-xs font-medium text-ink-500">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden />
          Secure review link
        </span>
      </header>

      <main className="mx-auto max-w-3xl px-6 py-10">
        {status === "loading" && (
          <div className="space-y-4">
            <Skeleton className="h-10 w-2/3" />
            <Skeleton className="h-64" />
            <Skeleton className="h-40" />
          </div>
        )}

        {status === "error" && (
          <Card className="p-10 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-ink-100">
              <ShieldCheck className="h-6 w-6 text-ink-500" />
            </div>
            <h1 className="mt-4 text-lg font-semibold text-ink-800">Link unavailable</h1>
            <p className="mt-1 text-sm text-ink-500">{error}</p>
          </Card>
        )}

        {status === "ready" && payload && (
          <div className="space-y-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <Badge variant="accent" dot>Campaign review</Badge>
                  {payload.itemCode && <Badge variant="muted">{payload.itemCode}</Badge>}
                </div>
                <h1 className="mt-3 text-2xl font-semibold tracking-tight text-ink-900">
                  {payload.headline || listing?.headline || "Untitled campaign"}
                </h1>
                {listing?.location && <p className="mt-1 text-sm text-ink-500">{listing.location}</p>}
              </div>
              {listing && (
                <div className="shrink-0 text-right">
                  {listing.showPrice && listing.price && (
                    <p className="text-lg font-bold text-gold-400">{naira(listing.price)}</p>
                  )}
                </div>
              )}
            </div>

            {listing && listing.photos.length > 0 && (
              <div className="grid grid-cols-4 gap-2">
                {listing.photos.slice(0, 4).map((src, i) => (
                  <div key={i} className="aspect-square overflow-hidden rounded-lg border border-ink-200">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={src} alt={`${payload.headline} photo ${i + 1}`} className="h-full w-full object-cover" />
                  </div>
                ))}
              </div>
            )}

            {listing && (
              <Card>
                <CardHeader>
                  <CardTitle>Listing details</CardTitle>
                </CardHeader>
                <dl className="grid gap-4 sm:grid-cols-2">
                  <Detail label="Property type" value={listing.propertyType} />
                  <Detail label="Bedrooms" value={listing.bedrooms ?? "—"} />
                  <Detail label="Item code" value={listing.itemCode ?? "—"} />
                  <Detail label="Developer credit" value={listing.developerCredit || "—"} />
                  {listing.description && (
                    <div className="sm:col-span-2">
                      <dt className="text-xs font-medium uppercase tracking-wider text-ink-500">Description</dt>
                      <dd className="mt-1 text-sm leading-relaxed text-ink-600">{listing.description}</dd>
                    </div>
                  )}
                </dl>
              </Card>
            )}

            {marketing?.captions && (
              <Card>
                <CardHeader>
                  <CardTitle>Ready-to-post captions</CardTitle>
                  <CardDescription>Copy any caption for immediate publishing.</CardDescription>
                </CardHeader>
                <div className="space-y-3">
                  {PLATFORMS.map((platform) => {
                    const text = marketing.captions?.[platform.key];
                    if (!text) return null;
                    return (
                      <div key={platform.key} className="rounded-lg border border-ink-200 bg-ink-50 p-4">
                        <div className="mb-2 flex items-center justify-between">
                          <span className="text-xs font-semibold text-ink-700">{platform.label}</span>
                          <button
                            onClick={() => copy(platform.key, text)}
                            className="btn-press focus-ring flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-ink-600 hover:bg-ink-100"
                          >
                            {copied === platform.key ? <Check className="h-3.5 w-3.5 text-success-500" /> : <Copy className="h-3.5 w-3.5" />}
                            {copied === platform.key ? "Copied" : "Copy"}
                          </button>
                        </div>
                        <p className="whitespace-pre-wrap text-sm leading-relaxed text-ink-600">{text}</p>
                      </div>
                    );
                  })}
                </div>
                {marketing.hashtags.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {marketing.hashtags.map((tag) => (
                      <Badge key={tag} variant="accent">#{tag.replace(/^#/, "")}</Badge>
                    ))}
                  </div>
                )}
              </Card>
            )}

            <Card>
              <CardHeader>
                <CardTitle>Your feedback</CardTitle>
                <CardDescription>
                  Approve this campaign or request changes before it goes live.
                </CardDescription>
              </CardHeader>
              {submitted ? (
                <div className="rounded-lg border border-success-500/30 bg-success-500/10 p-4 text-sm text-success-500">
                  Thank you! Your feedback has been sent to the studio team.
                </div>
              ) : (
                <div className="space-y-4">
                  <Textarea
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Optional notes for the studio team..."
                    rows={3}
                  />
                  <div className="flex flex-wrap justify-end gap-2">
                    <Button
                      variant="danger"
                      onClick={() => submit("request-changes")}
                      loading={submitting === "request-changes"}
                      disabled={submitting !== null}
                    >
                      <ThumbsDown className="h-4 w-4" /> Request changes
                    </Button>
                    <Button
                      onClick={() => submit("approved")}
                      loading={submitting === "approved"}
                      disabled={submitting !== null}
                    >
                      <ThumbsUp className="h-4 w-4" /> Approve campaign
                    </Button>
                  </div>
                </div>
              )}
            </Card>

            <p className="flex items-center justify-center gap-1.5 text-center text-xs text-ink-500">
              <Building2 className="h-3.5 w-3.5" aria-hidden />
              {listing?.photos.length ? `${listing.photos.length} image(s) included` : "Text-only review"}
            </p>
          </div>
        )}
      </main>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wider text-ink-500">{label}</dt>
      <dd className="mt-1 text-sm text-ink-700">{value}</dd>
    </div>
  );
}
