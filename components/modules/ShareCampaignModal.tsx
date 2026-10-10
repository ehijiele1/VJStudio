"use client";

import { useState } from "react";
import { Copy, Check, Link2, RefreshCw, ShieldCheck } from "lucide-react";
import { useData } from "@/lib/store/DataContext";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/toast";
import type { ShareLink, VaultSnapshot } from "@/lib/types";

interface ShareCampaignModalProps {
  open: boolean;
  onClose: () => void;
  sourceVaultId?: string | null;
  headline?: string;
  itemCode?: string | null;
  snapshot?: VaultSnapshot | null;
}

export function ShareCampaignModal({
  open,
  onClose,
  sourceVaultId = null,
  headline = "",
  itemCode = null,
  snapshot = null,
}: ShareCampaignModalProps) {
  const { createShareLink, shareLinks, revokeShareLink } = useData();
  const { toast } = useToast();
  const [creating, setCreating] = useState(false);
  const [created, setCreated] = useState<ShareLink | null>(null);
  const [copied, setCopied] = useState(false);

  const links = shareLinks.filter((l) => (sourceVaultId ? l.sourceVaultId === sourceVaultId : true));

  function linkUrl(link: ShareLink): string {
    return `${window.location.origin}/share/${link.id}?token=${link.token}`;
  }

  async function handleCreate() {
    if (!snapshot) return;
    setCreating(true);
    try {
      const link = await createShareLink({
        sourceVaultId,
        itemCode,
        headline,
        snapshot,
      });
      setCreated(link);
      toast("success", "Share link created", "Valid for 7 days.");
    } catch (err) {
      toast("error", "Create failed", err instanceof Error ? err.message : "Please try again.");
    } finally {
      setCreating(false);
    }
  }

  async function copyUrl(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      toast("error", "Copy failed", "Clipboard access was denied.");
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Share for Client Approval"
      description="Send a read-only review link to your client. Expires in 7 days."
      hideClose={false}
    >
      <div className="space-y-5">
        <div className="flex items-start gap-3 rounded-xl border border-ink-200 bg-ink-50 p-4">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-ink-100">
            <ShieldCheck className="h-4.5 w-4.5 text-gold-400" strokeWidth={1.75} />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-ink-700">{headline || "Untitled campaign"}</p>
            <p className="text-xs text-ink-500">
              {itemCode ? `${itemCode} · ` : ""}Clients can approve or request changes — no login required.
            </p>
          </div>
        </div>

        {created ? (
          <div className="space-y-3">
            <p className="label-base">Share link</p>
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Link2 className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-500" />
                <input readOnly value={linkUrl(created)} className="input-base pl-9 pr-3 font-mono text-xs" onFocus={(e) => e.target.select()} />
              </div>
              <Button variant="secondary" size="icon" onClick={() => copyUrl(linkUrl(created))} aria-label="Copy link">
                {copied ? <Check className="h-4 w-4 text-success-500" /> : <Copy className="h-4 w-4" />}
              </Button>
            </div>
            <Button variant="ghost" size="sm" onClick={handleCreate} loading={creating}>
              <RefreshCw className="h-3.5 w-3.5" /> Generate a new link
            </Button>
          </div>
        ) : (
          <Button onClick={handleCreate} loading={creating} disabled={!snapshot} className="w-full">
            <Link2 className="h-4 w-4" /> Generate client link
          </Button>
        )}

        {links.length > 0 && (
          <div>
            <p className="label-base">Active links ({links.filter((l) => l.status === "active").length})</p>
            <div className="max-h-48 space-y-2 overflow-y-auto">
              {links.map((link) => (
                <div key={link.id} className="flex items-center justify-between gap-3 rounded-lg border border-ink-200 bg-ink-50 px-3 py-2">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-ink-700">
                      {new Date(link.createdAt).toLocaleDateString()}
                      <span className="ml-2 text-ink-500">
                        {link.status === "active" ? `expires ${new Date(link.expiresAt).toLocaleDateString()}` : "revoked"}
                      </span>
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    {link.status === "active" && (
                      <Button variant="ghost" size="icon-sm" onClick={() => copyUrl(linkUrl(link))} aria-label="Copy link">
                        <Copy className="h-3.5 w-3.5" />
                      </Button>
                    )}
                    {link.status === "active" && (
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => {
                          revokeShareLink(link.id);
                          toast("info", "Link revoked");
                        }}
                        aria-label="Revoke link"
                        className="text-ink-500 hover:text-danger-500"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
