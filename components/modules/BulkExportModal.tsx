"use client";

import { useState } from "react";
import { Package, FileText, Images } from "lucide-react";
import { useCampaign } from "@/lib/store/CampaignStore";
import { useData } from "@/lib/store/DataContext";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import { downloadStudioZip } from "@/lib/exporter";

interface BulkExportModalProps {
  open: boolean;
  onClose: () => void;
}

export function BulkExportModal({ open, onClose }: BulkExportModalProps) {
  const { listing, marketing } = useCampaign();
  const { portfolio } = useData();
  const { toast } = useToast();
  const [includeActive, setIncludeActive] = useState(true);
  const [includePortfolio, setIncludePortfolio] = useState(true);
  const [exporting, setExporting] = useState(false);

  const hasActive = listing.headline.trim().length > 0;
  const canExport = (includeActive && hasActive) || (includePortfolio && portfolio.length > 0);

  async function handleExport() {
    setExporting(true);
    try {
      await downloadStudioZip({
        listing: includeActive && hasActive ? listing : undefined,
        marketing: includeActive && hasActive ? marketing : undefined,
        portfolio: includePortfolio && portfolio.length > 0 ? portfolio : undefined,
      });
      toast("success", "Export ready", "ZIP bundle downloaded.");
      onClose();
    } catch (err) {
      toast("error", "Export failed", err instanceof Error ? err.message : "Please try again.");
    } finally {
      setExporting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Bulk Export"
      description="Package your studio work into a portable ZIP bundle."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button onClick={handleExport} loading={exporting} disabled={!canExport}>
            <Package className="h-4 w-4" /> Download ZIP
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <ExportOption
          icon={FileText}
          title="Active campaign"
          caption={hasActive ? "Listing, captions, hashtags, storyboard & photos" : "No active campaign yet"}
          checked={includeActive}
          disabled={!hasActive}
          onChange={setIncludeActive}
        />
        <ExportOption
          icon={Images}
          title={`Portfolio (${portfolio.length})`}
          caption={portfolio.length > 0 ? "All listings with summary CSV" : "No portfolio items yet"}
          checked={includePortfolio}
          disabled={portfolio.length === 0}
          onChange={setIncludePortfolio}
        />
      </div>
    </Modal>
  );
}

function ExportOption({
  icon: Icon,
  title,
  caption,
  checked,
  disabled,
  onChange,
}: {
  icon: typeof FileText;
  title: string;
  caption: string;
  checked: boolean;
  disabled: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "btn-press focus-ring flex w-full items-center gap-3 rounded-xl border p-4 text-left transition-colors",
        checked ? "border-gold-500/40 bg-gold-500/5" : "border-ink-200 bg-ink-50",
        disabled && "cursor-not-allowed opacity-40",
      )}
      aria-pressed={checked}
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-ink-100">
        <Icon className="h-5 w-5 text-gold-400" strokeWidth={1.75} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium text-ink-700">{title}</span>
        <span className="block truncate text-xs text-ink-500">{caption}</span>
      </span>
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={() => onChange(!checked)}
        className="h-4 w-4 shrink-0 accent-gold-500"
        aria-label={`Include ${title}`}
      />
    </button>
  );
}
