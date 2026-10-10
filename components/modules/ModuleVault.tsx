"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Archive, Share2, Trash2, RotateCcw, ChevronDown, Layers } from "lucide-react";
import { useData } from "@/lib/store/DataContext";
import { useCampaign } from "@/lib/store/CampaignStore";
import { useToast } from "@/components/ui/toast";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { ShareCampaignModal } from "@/components/modules/ShareCampaignModal";
import { cn } from "@/lib/utils";
import type { TabId } from "@/lib/navigation";
import type { VaultSnapshot } from "@/lib/types";

interface ModuleVaultProps {
  onNavigate: (tab: TabId) => void;
}

export default function ModuleVault({ onNavigate }: ModuleVaultProps) {
  const { vault, deleteVaultItem } = useData();
  const { updateListing, setCaptions, setHashtags, setStoryboardScenes } = useCampaign();
  const { toast } = useToast();
  const [expanded, setExpanded] = useState<string | null>(null);
  const [shareItem, setShareItem] = useState<string | null>(null);

  const shareTarget = vault.find((v) => v.id === shareItem) ?? null;

  const restore = (snapshot: VaultSnapshot) => {
    updateListing({ ...snapshot.listing });
    if (snapshot.marketing.captions) setCaptions(snapshot.marketing.captions);
    setHashtags(snapshot.marketing.hashtags);
    setStoryboardScenes(snapshot.marketing.storyboardScenes);
    toast("success", "Campaign restored", "Vault snapshot loaded into the studio.");
    onNavigate("property");
  };

  if (vault.length === 0) {
    return (
      <EmptyState
        icon={Archive}
        title="Vault is empty"
        description="Save finished campaigns from the header to build your eFlier vault with version history."
        className="h-full"
      />
    );
  }

  return (
    <div className="grid gap-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold tracking-tight text-ink-800">eFlier Vault</h2>
          <p className="text-sm text-ink-500">{vault.length} archived campaign(s) · up to 20 versions each</p>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {vault.map((item) => {
          const isOpen = expanded === item.id;
          const photo = item.snapshot.listing.photos[0];
          return (
            <Card key={item.id} className="overflow-hidden">
              <div className="flex gap-4 p-5">
                <div className="h-24 w-24 shrink-0 overflow-hidden rounded-lg border border-ink-200 bg-ink-50">
                  {photo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={photo} alt={item.headline} className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-ink-500">
                      <Archive className="h-6 w-6" />
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="truncate text-sm font-semibold text-ink-800">{item.headline}</p>
                    <Badge variant="accent">v{item.version}</Badge>
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs text-ink-500">
                    {item.snapshot.listing.location ?? "—"}
                    {item.snapshot.listing.price ? ` · ${item.snapshot.listing.price}` : ""}
                  </p>
                  <p className="mt-1 text-[11px] text-ink-500">
                    Saved {new Date(item.processedAt).toLocaleString()} · {item.versions.length} version(s)
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button size="sm" onClick={() => restore(item.snapshot)}>
                      <RotateCcw className="h-3.5 w-3.5" /> Restore
                    </Button>
                    <Button size="sm" variant="secondary" onClick={() => setShareItem(item.id)}>
                      <Share2 className="h-3.5 w-3.5" /> Share
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        deleteVaultItem(item.id);
                        toast("info", "Vault item deleted");
                      }}
                      className="text-ink-500 hover:text-danger-500"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </div>

              {item.versions.length > 1 && (
                <div className="border-t border-ink-200">
                  <button
                    onClick={() => setExpanded(isOpen ? null : item.id)}
                    className="btn-press focus-ring flex w-full items-center justify-between px-5 py-3 text-xs font-medium text-ink-600 hover:bg-ink-50"
                    aria-expanded={isOpen}
                  >
                    <span className="flex items-center gap-2">
                      <Layers className="h-3.5 w-3.5" /> Version history
                    </span>
                    <ChevronDown className={cn("h-4 w-4 transition-transform", isOpen && "rotate-180")} />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                        className="overflow-hidden"
                      >
                        <ul className="divide-y divide-ink-200/60 px-5 pb-3">
                          {[...item.versions].reverse().map((v) => (
                            <li key={v.version} className="flex items-center justify-between gap-3 py-2">
                              <div className="min-w-0">
                                <p className="text-xs font-medium text-ink-700">Version {v.version}</p>
                                <p className="text-[11px] text-ink-500">{new Date(v.savedAt).toLocaleString()}</p>
                              </div>
                              <Button variant="ghost" size="sm" onClick={() => restore(v.snapshot)}>
                                Load
                              </Button>
                            </li>
                          ))}
                        </ul>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}
            </Card>
          );
        })}
      </div>

      <ShareCampaignModal
        open={Boolean(shareTarget)}
        onClose={() => setShareItem(null)}
        sourceVaultId={shareTarget?.id ?? null}
        headline={shareTarget?.headline ?? ""}
        itemCode={shareTarget?.itemCode ?? null}
        snapshot={shareTarget?.snapshot ?? null}
      />
    </div>
  );
}
