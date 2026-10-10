"use client";

import { useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ImagePlus, MoveLeft, MoveRight, Star, Download, GripVertical, Palette } from "lucide-react";
import { useCampaign } from "@/lib/store/CampaignStore";
import { useData } from "@/lib/store/DataContext";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Input, Select, Textarea } from "@/components/ui/Field";
import { EmptyState } from "@/components/ui/EmptyState";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import { RATIO_SIZES, renderPicture, downloadDataUrl, type AspectRatioKey, type OverlayConfig } from "@/lib/pictureRenderer";

const BANNERS = [
  { value: "", label: "No banner" },
  { value: "#f59e0b", label: "JUST LISTED" },
  { value: "#dc2626", label: "DISTRESS SALE" },
  { value: "#059669", label: "UNDER OFFER" },
  { value: "#2563eb", label: "NEW RELEASE" },
];

const BAR_COLORS = [
  { value: "#09090b", label: "Black" },
  { value: "#dc2626", label: "Red" },
  { value: "#059669", label: "Green" },
  { value: "#2563eb", label: "Blue" },
  { value: "#7c3aed", label: "Violet" },
];

export default function ModulePictureGenerator() {
  const { listing, setPhotos } = useCampaign();
  const { brandAssets } = useData();
  const { toast } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);

  const brand = brandAssets.find((a) => a.type === "logo") ?? null;

  const [ratio, setRatio] = useState<AspectRatioKey>("1:1");
  const [banner, setBanner] = useState("#f59e0b");
  const [barColor, setBarColor] = useState("#09090b");
  const [headline, setHeadline] = useState(listing.headline || "Luxury Home for Sale");
  const [priceLine, setPriceLine] = useState(listing.price || "₦55,000,000");
  const [creditLine, setCreditLine] = useState(listing.developerCredit || "Marketed by VannieJay");
  const [useLogo, setUseLogo] = useState(false);
  const [logoOpacity, setLogoOpacity] = useState(0.85);
  const [logoSize, setLogoSize] = useState(18);
  const [rendering, setRendering] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);

  const photos = listing.photos;

  const addPhotos = (files: FileList | null) => {
    if (!files) return;
    const readers = Array.from(files).map(
      (file) =>
        new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = reject;
          reader.readAsDataURL(file);
        }),
    );
    Promise.all(readers).then((dataUrls) => {
      setPhotos([...photos, ...dataUrls]);
    });
  };

  const move = (index: number, dir: -1 | 1) => {
    const next = [...photos];
    const target = index + dir;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    setPhotos(next);
  };

  const setCover = (index: number) => {
    const next = [...photos];
    const [item] = next.splice(index, 1);
    next.unshift(item);
    setPhotos(next);
    toast("success", "Cover updated", "This photo is now the primary image.");
  };

  const handleRender = async () => {
    if (photos.length === 0) {
      toast("error", "No photos", "Add at least one property photo first.");
      return;
    }
    setRendering(true);
    try {
      const config: OverlayConfig = {
        headline,
        priceLine,
        creditLine,
        banner,
        bannerColor: banner,
        barColor,
        showPrice: listing.showPrice,
        logoDataUrl: useLogo && brand?.logoUrl ? brand.logoUrl : undefined,
        logoOpacity,
        logoSize,
      };
      const dataUrl = await renderPicture(photos[0], ratio, config);
      setPreview(dataUrl);
    } catch (err) {
      toast("error", "Render failed", err instanceof Error ? err.message : "Please try again.");
    } finally {
      setRendering(false);
    }
  };

  const handleDownload = () => {
    if (!preview) return;
    downloadDataUrl(preview, `vanniejay-${ratio.replace(":", "-")}.png`);
    toast("success", "Image saved", "PNG downloaded.");
  };

  return (
    <div className="grid gap-6 p-6 xl:grid-cols-3">
      {/* Left: gallery */}
      <Card className="xl:col-span-1">
        <CardHeader>
          <div>
            <CardTitle>Photo Gallery</CardTitle>
            <CardDescription>Reorder photos & set the cover image.</CardDescription>
          </div>
          <Badge variant="muted">{photos.length} photo(s)</Badge>
        </CardHeader>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => {
            addPhotos(e.target.files);
            e.target.value = "";
          }}
        />
        {photos.length === 0 ? (
          <EmptyState
            icon={ImagePlus}
            title="No property photos"
            description="Add photos to build branded marketing graphics."
            action={
              <Button variant="secondary" onClick={() => fileRef.current?.click()}>
                <ImagePlus className="h-4 w-4" /> Add photos
              </Button>
            }
          />
        ) : (
          <div className="space-y-2">
            {photos.map((src, i) => (
              <div
                key={src.slice(0, 40) + i}
                className="flex items-center gap-3 rounded-lg border border-ink-200 bg-ink-50 p-2"
              >
                <GripVertical className="h-4 w-4 shrink-0 text-ink-500" />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt={`Photo ${i + 1}`} className="h-12 w-12 shrink-0 rounded-md object-cover" />
                <div className="min-w-0 flex-1">
                  {i === 0 ? (
                    <Badge variant="accent" dot>Cover</Badge>
                  ) : (
                    <span className="text-xs text-ink-500">Photo {i + 1}</span>
                  )}
                </div>
                <button
                  onClick={() => move(i, -1)}
                  disabled={i === 0}
                  className="btn-press focus-ring rounded-md p-1.5 text-ink-500 hover:bg-ink-100 disabled:opacity-30"
                  aria-label="Move left"
                >
                  <MoveLeft className="h-4 w-4" />
                </button>
                <button
                  onClick={() => move(i, 1)}
                  disabled={i === photos.length - 1}
                  className="btn-press focus-ring rounded-md p-1.5 text-ink-500 hover:bg-ink-100 disabled:opacity-30"
                  aria-label="Move right"
                >
                  <MoveRight className="h-4 w-4" />
                </button>
                <button
                  onClick={() => setCover(i)}
                  disabled={i === 0}
                  className="btn-press focus-ring rounded-md p-1.5 text-ink-500 hover:bg-ink-100 disabled:opacity-30"
                  aria-label="Set as cover"
                >
                  <Star className="h-4 w-4" />
                </button>
              </div>
            ))}
            <Button variant="secondary" className="mt-2 w-full" onClick={() => fileRef.current?.click()}>
              <ImagePlus className="h-4 w-4" /> Add more
            </Button>
          </div>
        )}
      </Card>

      {/* Middle: overlay config */}
      <Card className="xl:col-span-1">
        <CardHeader>
          <CardTitle>Overlay Config</CardTitle>
          <CardDescription>Branded text, banner, and price bar.</CardDescription>
        </CardHeader>
        <div className="space-y-4">
          <div>
            <p className="label-base">Aspect Ratio</p>
            <div className="grid grid-cols-4 gap-2">
              {(Object.keys(RATIO_SIZES) as AspectRatioKey[]).map((r) => {
                const active = ratio === r;
                return (
                  <button
                    key={r}
                    onClick={() => setRatio(r)}
                    className={cn(
                      "btn-press focus-ring flex flex-col items-center gap-1 rounded-lg border py-2.5 transition-colors",
                      active ? "border-gold-500/50 bg-gold-500/10" : "border-ink-200 hover:bg-ink-50",
                    )}
                    aria-pressed={active}
                  >
                    <span className={cn("text-xs font-semibold", active ? "text-gold-400" : "text-ink-600")}>{r}</span>
                    <span className="text-[10px] text-ink-500">{RATIO_SIZES[r].label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <Textarea label="Headline" value={headline} onChange={(e) => setHeadline(e.target.value)} rows={2} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Price Line" value={priceLine} onChange={(e) => setPriceLine(e.target.value)} />
            <Input label="Credit Line" value={creditLine} onChange={(e) => setCreditLine(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Banner Badge"
              value={banner}
              onChange={(e) => setBanner(e.target.value)}
              options={BANNERS}
            />
            <Select
              label="Price Bar Color"
              value={barColor}
              onChange={(e) => setBarColor(e.target.value)}
              options={BAR_COLORS}
            />
          </div>

          <div className="space-y-3 rounded-xl border border-ink-200 bg-ink-50 p-4">
            <div className="flex items-center justify-between">
              <p className="label-base mb-0">Logo Watermark</p>
              <button
                role="switch"
                aria-checked={useLogo}
                onClick={() => setUseLogo((v) => !v)}
                disabled={!brand?.logoUrl}
                className={cn(
                  "btn-press relative h-5.5 w-10 rounded-full border transition-colors disabled:opacity-40",
                  useLogo ? "border-gold-500/50 bg-gold-500" : "border-ink-300 bg-ink-200",
                )}
              >
                <span
                  className={cn(
                    "absolute top-1/2 h-4 w-4 -translate-y-1/2 rounded-full bg-ink-0 shadow transition-all",
                    useLogo ? "left-[calc(100%-18px)]" : "left-1",
                  )}
                />
              </button>
            </div>
            {brand?.logoUrl ? (
              <div className="flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={brand.logoUrl} alt="" className="h-9 w-9 rounded-md border border-ink-200 bg-ink-0 object-contain" />
                <p className="text-xs text-ink-500">Watermark from your brand asset · {brand.businessName}</p>
              </div>
            ) : (
              <p className="flex items-center gap-1.5 text-xs text-ink-500">
                <Palette className="h-3.5 w-3.5" />
                Upload a logo in the Brand modal (header).
              </p>
            )}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="label-base">Opacity · {Math.round(logoOpacity * 100)}%</p>
                <input
                  type="range"
                  min={20}
                  max={100}
                  value={logoOpacity * 100}
                  onChange={(e) => setLogoOpacity(Number(e.target.value) / 100)}
                  className="w-full accent-[#f59e0b]"
                />
              </div>
              <div>
                <p className="label-base">Size · {logoSize}%</p>
                <input
                  type="range"
                  min={8}
                  max={40}
                  value={logoSize}
                  onChange={(e) => setLogoSize(Number(e.target.value))}
                  className="w-full accent-[#f59e0b]"
                />
              </div>
            </div>
          </div>

          <Button onClick={handleRender} loading={rendering} className="w-full">
            Render Preview
          </Button>
          <Button variant="secondary" onClick={handleDownload} disabled={!preview} className="w-full">
            <Download className="h-4 w-4" /> Download PNG
          </Button>
        </div>
      </Card>

      {/* Right: preview */}
      <Card className="flex min-h-[420px] flex-col xl:col-span-1">
        <CardHeader>
          <CardTitle>Preview</CardTitle>
          <CardDescription>{RATIO_SIZES[ratio].width}×{RATIO_SIZES[ratio].height}px</CardDescription>
        </CardHeader>
        <AnimatePresence mode="wait">
          {preview ? (
            <motion.div key="preview" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-1 items-center justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={preview} alt="Rendered graphic preview" className="max-h-[560px] w-full rounded-lg border border-ink-200 object-contain" />
            </motion.div>
          ) : (
            <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-1 items-center justify-center">
              <EmptyState
                icon={ImagePlus}
                title="No preview yet"
                description="Configure the overlay and press Render Preview."
              />
            </motion.div>
          )}
        </AnimatePresence>
      </Card>
    </div>
  );
}
