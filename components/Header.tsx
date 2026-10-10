"use client";

import { useState } from "react";
import { Archive, Check, Download, Loader2, Palette, Share2, Sparkles } from "lucide-react";
import { useCampaign } from "@/lib/store/CampaignStore";
import { useData } from "@/lib/store/DataContext";
import { useToast } from "@/components/ui/toast";
import { BulkExportModal } from "@/components/modules/BulkExportModal";
import { ShareCampaignModal } from "@/components/modules/ShareCampaignModal";
import { BrandAssetsModal } from "@/components/modules/BrandAssetsModal";
import { cn } from "@/lib/utils";
import type { TabDefinition } from "@/lib/navigation";

interface HeaderProps {
  tab: TabDefinition;
}

export function Header({ tab }: HeaderProps) {
  const { listing, marketing, saveStatus, lastSavedAt } = useCampaign();
  const { saveToVault } = useData();
  const { toast } = useToast();
  const [exportOpen, setExportOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [brandOpen, setBrandOpen] = useState(false);
  const [savingVault, setSavingVault] = useState(false);
  const Icon = tab.icon;

  async function handleSaveToVault() {
    setSavingVault(true);
    try {
      await saveToVault(listing, marketing);
      toast("success", "Saved to vault", "Campaign archived with version history.");
    } catch (err) {
      toast("error", "Vault save failed", err instanceof Error ? err.message : "Please try again.");
    } finally {
      setSavingVault(false);
    }
  }

  return (
    <header className="flex h-16 shrink-0 items-center justify-between gap-4 border-b border-ink-200 bg-ink-0 px-6">
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-ink-200 bg-ink-100">
          <Icon className="h-4.5 w-4.5 text-gold-400" strokeWidth={1.75} />
        </div>
        <div>
          <h1 className="text-sm font-semibold tracking-tight text-ink-800">{tab.label}</h1>
          <p className="text-xs text-ink-500">{tab.description}</p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <SaveStatusBadge status={saveStatus} lastSavedAt={lastSavedAt} />
        <button
          onClick={() => setBrandOpen(true)}
          className="btn-press focus-ring inline-flex items-center gap-1.5 rounded-lg border border-ink-200 bg-ink-100 px-3 py-2 text-xs font-medium text-ink-600 transition-colors duration-200 hover:bg-ink-200 hover:text-ink-700"
          title="Brand assets"
        >
          <Palette className="h-3.5 w-3.5" aria-hidden />
          <span className="hidden lg:inline">Brand</span>
        </button>
        <button
          onClick={handleSaveToVault}
          disabled={savingVault}
          className="btn-press focus-ring inline-flex items-center gap-1.5 rounded-lg border border-ink-200 bg-ink-100 px-3 py-2 text-xs font-medium text-ink-600 transition-colors duration-200 hover:bg-ink-200 hover:text-ink-700 disabled:opacity-60"
          title="Save campaign to vault"
        >
          {savingVault ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
          ) : (
            <Archive className="h-3.5 w-3.5" aria-hidden />
          )}
          <span className="hidden lg:inline">Vault</span>
        </button>
        <button
          onClick={() => setShareOpen(true)}
          className="btn-press focus-ring inline-flex items-center gap-1.5 rounded-lg border border-gold-500/40 bg-gold-500/10 px-3 py-2 text-xs font-medium text-gold-400 transition-colors duration-200 hover:bg-gold-500/15"
          title="Share campaign for approval"
        >
          <Share2 className="h-3.5 w-3.5" aria-hidden />
          Share
        </button>
        <button
          onClick={() => setExportOpen(true)}
          className="btn-press focus-ring inline-flex items-center gap-1.5 rounded-lg border border-ink-200 bg-ink-100 px-3 py-2 text-xs font-medium text-ink-600 transition-colors duration-200 hover:bg-ink-200 hover:text-ink-700"
        >
          <Download className="h-3.5 w-3.5" aria-hidden />
          Export
        </button>
        <span className="hidden items-center gap-1.5 rounded-full border border-gold-500/30 bg-gold-500/10 px-3 py-1 text-xs font-medium text-gold-400 lg:inline-flex">
          <Sparkles className="h-3.5 w-3.5" aria-hidden />
          AI Studio
        </span>
      </div>

      <BulkExportModal open={exportOpen} onClose={() => setExportOpen(false)} />
      <ShareCampaignModal open={shareOpen} onClose={() => setShareOpen(false)} snapshot={{ listing, marketing }} />
      <BrandAssetsModal open={brandOpen} onClose={() => setBrandOpen(false)} />
    </header>
  );
}

function SaveStatusBadge({ status, lastSavedAt }: { status: "idle" | "saving" | "saved"; lastSavedAt: number | null }) {
  if (status === "saving") {
    return (
      <span className="inline-flex items-center gap-2 rounded-full border border-ink-200 bg-ink-100 px-3 py-1.5 text-xs font-medium text-ink-600">
        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
        Saving...
      </span>
    );
  }
  if (status === "saved") {
    return (
      <span className="inline-flex items-center gap-2 rounded-full border border-success-500/30 bg-success-500/10 px-3 py-1.5 text-xs font-medium text-success-500">
        <Check className="h-3.5 w-3.5" aria-hidden />
        Changes saved
      </span>
    );
  }
  return (
    <span
      className={cn(
        "hidden items-center gap-2 rounded-full border border-ink-200 bg-ink-100 px-3 py-1.5 text-xs font-medium text-ink-500 md:inline-flex",
      )}
    >
      {lastSavedAt ? new Date(lastSavedAt).toLocaleTimeString() : "All changes saved"}
    </span>
  );
}
