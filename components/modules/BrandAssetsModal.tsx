"use client";

import { useRef, useState } from "react";
import { Upload, Trash2, CheckCircle2 } from "lucide-react";
import { useData } from "@/lib/store/DataContext";
import { useToast } from "@/components/ui/toast";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Field";

interface BrandAssetsModalProps {
  open: boolean;
  onClose: () => void;
}

export function BrandAssetsModal({ open, onClose }: BrandAssetsModalProps) {
  const { brandAssets, upsertBrandAsset, deleteBrandAsset } = useData();
  const { toast } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);

  const primary = brandAssets.find((a) => a.type === "logo") ?? null;

  const [businessName, setBusinessName] = useState(primary?.businessName ?? "VannieJay Business Services");
  const [primaryColor, setPrimaryColor] = useState(primary?.primaryColor ?? "#f59e0b");
  const [accentColor, setAccentColor] = useState(primary?.accentColor ?? "#d4d4d8");
  const [textColor, setTextColor] = useState(primary?.textColor ?? "#ffffff");
  const [logoUrl, setLogoUrl] = useState(primary?.logoUrl ?? "");
  const [saving, setSaving] = useState(false);

  function pickLogo(file: File | undefined) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setLogoUrl(String(reader.result));
    reader.onerror = () => toast("error", "Read failed", "Could not read the logo file.");
    reader.readAsDataURL(file);
  }

  async function handleSave() {
    setSaving(true);
    try {
      await upsertBrandAsset({
        id: primary?.id,
        name: businessName.trim() || "Primary brand",
        type: "logo",
        logoUrl: logoUrl || undefined,
        primaryColor,
        accentColor,
        textColor,
        businessName: businessName.trim() || "VannieJay Business Services",
      });
      toast("success", "Brand saved", "Your brand will be applied across the studio.");
      onClose();
    } catch (err) {
      toast("error", "Save failed", err instanceof Error ? err.message : "Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Brand Assets"
      description="Logo, business name, and colors used in generated graphics."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSave} loading={saving}>
            <CheckCircle2 className="h-4 w-4" /> Save brand
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div>
          <p className="label-base">Logo</p>
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/webp,image/jpeg,image/svg+xml"
            className="hidden"
            onChange={(e) => {
              pickLogo(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          {logoUrl ? (
            <div className="flex items-center gap-3 rounded-lg border border-ink-200 bg-ink-50 p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={logoUrl} alt="Brand logo preview" className="h-12 w-12 rounded-md border border-ink-200 bg-ink-100 object-contain" />
              <div className="flex-1">
                <p className="text-xs font-medium text-ink-700">Logo uploaded</p>
                <p className="text-[11px] text-ink-500">Applied as a watermark on rendered graphics.</p>
              </div>
              <Button variant="ghost" size="icon-sm" onClick={() => setLogoUrl("")} aria-label="Remove logo">
                <Trash2 className="h-3.5 w-3.5 text-ink-500" />
              </Button>
            </div>
          ) : (
            <button
              onClick={() => fileRef.current?.click()}
              className="btn-press focus-ring flex h-20 w-full flex-col items-center justify-center gap-1.5 rounded-lg border-2 border-dashed border-ink-300 bg-ink-50 text-xs text-ink-500 transition-colors hover:border-ink-400"
            >
              <Upload className="h-5 w-5" />
              Upload logo
            </button>
          )}
        </div>

        <Input
          label="Business name"
          value={businessName}
          onChange={(e) => setBusinessName(e.target.value)}
          placeholder="VannieJay Business Services"
        />

        <div className="grid grid-cols-3 gap-3">
          <ColorField label="Primary" value={primaryColor} onChange={setPrimaryColor} />
          <ColorField label="Accent" value={accentColor} onChange={setAccentColor} />
          <ColorField label="Text" value={textColor} onChange={setTextColor} />
        </div>

        {primary && (
          <div className="flex items-center justify-between rounded-lg border border-ink-200 bg-ink-50 px-3 py-2">
            <span className="text-xs text-ink-500">Saved brand asset</span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                deleteBrandAsset(primary.id);
                toast("info", "Brand asset removed");
              }}
              className="text-ink-500 hover:text-danger-500"
            >
              <Trash2 className="h-3.5 w-3.5" /> Remove
            </Button>
          </div>
        )}
      </div>
    </Modal>
  );
}

function ColorField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div>
      <p className="label-base">{label}</p>
      <div className="flex items-center gap-2 rounded-lg border border-ink-200 bg-ink-50 px-2.5 py-1.5">
        <span className="h-6 w-6 shrink-0 rounded-md border border-ink-200" style={{ background: value }} />
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full bg-transparent font-mono text-xs text-ink-700 focus:outline-none"
          aria-label={`${label} color`}
        />
      </div>
      <input
        type="color"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1.5 h-5 w-full cursor-pointer rounded border-0 bg-transparent"
        aria-label={`${label} color picker`}
      />
    </div>
  );
}
