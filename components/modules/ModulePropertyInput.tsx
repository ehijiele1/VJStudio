"use client";

import { useCallback, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Upload,
  Sparkles,
  Table2,
  LayoutList,
  Search,
  Download,
  FileUp,
  CheckCircle2,
  ArrowLeftRight,
  ImagePlus,
  Trash2,
} from "lucide-react";
import { useCampaign } from "@/lib/store/CampaignStore";
import { useData } from "@/lib/store/DataContext";
import { extractFlier } from "@/lib/ai-service";
import { Input, Select, Textarea } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/toast";
import { cn, uid } from "@/lib/utils";
import type { PropertyListing, PropertyType } from "@/lib/types";

const PROPERTY_TYPES: PropertyType[] = ["Duplex", "Bungalow", "Terrace", "Land", "Commercial", "Apartment"];

export default function ModulePropertyInput() {
  const { listing, updateListing, setPhotos } = useCampaign();
  const { portfolio, addPortfolioItems, updatePortfolioItem, removePortfolioItem } = useData();
  const { toast } = useToast();
  const [mode, setMode] = useState<"single" | "bulk">("single");
  const [extracting, setExtracting] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedRows, setSelectedRows] = useState<Set<string>>(new Set());
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(
    async (file: File) => {
      if (!file.type.startsWith("image/")) {
        toast("error", "Unsupported file", "Please upload a PNG, JPEG or WebP flyer.");
        return;
      }
      setExtracting(true);
      try {
        const reader = new FileReader();
        reader.onload = async () => {
          const base64 = String(reader.result);
          const result = await extractFlier(base64, file.name);
          updateListing({
            price: result.price,
            location: result.location,
            propertyType: (result.propertyType as PropertyType) ?? listing.propertyType,
            bedrooms: result.bedrooms,
            itemCode: result.itemCode,
            headline: result.headline ?? listing.headline,
            developerCredit: result.developerCredit ?? listing.developerCredit,
            description: result.description ?? listing.description,
          });
          setPhotos([base64]);
          toast("success", "Listing extracted", result.extractionNote);
        };
        reader.onerror = () => toast("error", "Read failed", "Could not read the uploaded file.");
        reader.readAsDataURL(file);
      } catch (err) {
        toast("error", "Extraction failed", err instanceof Error ? err.message : "Please try again.");
      } finally {
        setExtracting(false);
      }
    },
    [listing.propertyType, listing.headline, listing.developerCredit, listing.description, setPhotos, toast, updateListing],
  );

  const importCsv = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = () => {
        const text = String(reader.result);
        const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
        if (lines.length < 2) {
          toast("error", "CSV too short", "Expected a header row and at least one listing.");
          return;
        }
        const headers = lines[0].split(",").map((h) => h.trim().toLowerCase());
        const parsed = lines.slice(1).map((line) => {
          const cells = line.split(",").map((c) => c.trim());
          const row: Record<string, string> = {};
          headers.forEach((h, i) => (row[h] = cells[i] ?? ""));
          return row;
        });
        const listings = parsed.map<PropertyListing>((row) => ({
          id: uid(),
          headline: row.headline || row.title || "Untitled listing",
          price: row.price || null,
          location: row.location || null,
          propertyType: (row.propertytype as PropertyType) || "Duplex",
          bedrooms: row.bedrooms || null,
          itemCode: row.itemcode || null,
          developerCredit: row.developercredit || "",
          description: row.description || "",
          photos: [],
          showPrice: true,
          tone: "Premium & Aspirational",
          targetPlatform: "All Platforms",
        }));
        addPortfolioItems(listings);
        toast("success", "CSV imported", `${listings.length} listing(s) added to portfolio.`);
      };
      reader.readAsText(file);
    },
    [addPortfolioItems, toast],
  );
  const exportCsv = () => {
    const headers = ["headline", "price", "location", "propertyType", "bedrooms", "itemCode", "developerCredit"];
    const rows = portfolio.map((l) =>
      [l.headline, l.price ?? "", l.location ?? "", l.propertyType, l.bedrooms ?? "", l.itemCode ?? "", l.developerCredit]
        .map((c) => `"${String(c).replace(/"/g, '""')}"`)
        .join(","),
    );
    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "vanniejay-portfolio.csv";
    a.click();
    URL.revokeObjectURL(url);
    toast("success", "CSV exported", `${portfolio.length} listing(s).`);
  };

  const loadActive = (item: PropertyListing) => {
    updateListing({ ...item });
    toast("info", "Listing loaded", "Portfolio item is now active in the studio.");
  };

  const toggleRow = (id: string) => {
    setSelectedRows((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const filtered = portfolio.filter((l) =>
    [l.headline, l.location, l.itemCode, l.propertyType]
      .join(" ")
      .toLowerCase()
      .includes(search.toLowerCase()),
  );

  return (
    <div className="grid gap-6 p-6">
      {/* Mode switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <SegmentedControl value={mode} onChange={setMode} />
        <input
          ref={fileRef}
          type="file"
          accept=".csv,image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            if (mode === "bulk") importCsv(file);
            else handleFile(file);
            e.target.value = "";
          }}
        />
      </div>

      {mode === "single" ? (
        <SingleMode
          extracting={extracting}
          onBrowse={() => fileRef.current?.click()}
          listing={listing}
          updateListing={updateListing}
        />
      ) : (
        <BulkMode
          portfolio={filtered}
          search={search}
          setSearch={setSearch}
          selectedRows={selectedRows}
          toggleRow={toggleRow}
          onImport={() => fileRef.current?.click()}
          onExport={exportCsv}
          onLoadActive={loadActive}
          onUpdateRow={(id, patch) => updatePortfolioItem(id, patch)}
          onRemoveRow={(id) => removePortfolioItem(id)}
        />
      )}
    </div>
  );
}

function SegmentedControl({ value, onChange }: { value: "single" | "bulk"; onChange: (v: "single" | "bulk") => void }) {
  return (
    <div className="inline-flex rounded-lg border border-ink-200 bg-ink-100 p-1">
      {(
        [
          { id: "single", label: "Single Property", icon: LayoutList },
          { id: "bulk", label: "Bulk Portfolio", icon: Table2 },
        ] as const
      ).map((opt) => {
        const Icon = opt.icon;
        const active = value === opt.id;
        return (
          <button
            key={opt.id}
            onClick={() => onChange(opt.id)}
            className={cn(
              "btn-press focus-ring relative flex items-center gap-2 rounded-md px-4 py-1.5 text-sm font-medium transition-colors",
              active ? "text-ink-0" : "text-ink-500 hover:text-ink-700",
            )}
            aria-pressed={active}
          >
            {active && (
              <motion.span layoutId="seg-active" className="absolute inset-0 rounded-md bg-gold-500" transition={{ type: "spring", stiffness: 400, damping: 32 }} />
            )}
            <Icon className="relative z-10 h-4 w-4" />
            <span className="relative z-10">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}

function SingleMode({
  extracting,
  onBrowse,
  listing,
  updateListing,
}: {
  extracting: boolean;
  onBrowse: () => void;
  listing: PropertyListing;
  updateListing: (patch: Partial<PropertyListing>) => void;
}) {
  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <Card className="lg:col-span-2">
        <CardHeader>
          <div>
            <CardTitle>eFlier Extraction</CardTitle>
            <CardDescription>Upload a flyer and let AI parse the listing.</CardDescription>
          </div>
          <Badge variant="accent" dot>Gemini Vision</Badge>
        </CardHeader>
        <AnimatePresence mode="wait">
          {extracting ? (
            <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <div className="space-y-3">
                <Skeleton className="h-40" />
                <Skeleton className="h-8" />
                <Skeleton className="h-8" />
              </div>
            </motion.div>
          ) : listing.photos.length > 0 ? (
            <motion.div key="preview" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <div className="relative mb-4 overflow-hidden rounded-xl border border-ink-200">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={listing.photos[0]} alt="eFlier preview" className="h-52 w-full object-cover" />
                <span className="absolute right-2 top-2 flex items-center gap-1 rounded-full bg-ink-0/80 px-2 py-0.5 text-xs text-success-500 backdrop-blur">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Extracted
                </span>
              </div>
              <Button variant="secondary" className="w-full" onClick={onBrowse}>
                <ImagePlus className="h-4 w-4" /> Replace flyer
              </Button>
            </motion.div>
          ) : (
            <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <DropZone onBrowse={onBrowse} />
            </motion.div>
          )}
        </AnimatePresence>
      </Card>

      <Card className="lg:col-span-3">
        <CardHeader>
          <div>
            <CardTitle>Listing Details</CardTitle>
            <CardDescription>Editable property parameters for the studio.</CardDescription>
          </div>
          <Badge variant="muted">{listing.photos.length} photo(s)</Badge>
        </CardHeader>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Input
              label="Headline"
              value={listing.headline}
              onChange={(e) => updateListing({ headline: e.target.value })}
              placeholder="Luxury 4-Bedroom Duplex in Lekki Phase 1"
            />
          </div>
          <Input
            label="Price"
            value={listing.price ?? ""}
            onChange={(e) => updateListing({ price: e.target.value || null })}
            placeholder="₦55,000,000"
          />
          <Input
            label="Location"
            value={listing.location ?? ""}
            onChange={(e) => updateListing({ location: e.target.value || null })}
            placeholder="Lekki Phase 1, Lagos"
          />
          <Select
            label="Property Type"
            value={listing.propertyType}
            onChange={(e) => updateListing({ propertyType: e.target.value as PropertyType })}
            options={PROPERTY_TYPES.map((t) => ({ value: t, label: t }))}
          />
          <Input
            label="Bedrooms"
            value={listing.bedrooms ?? ""}
            onChange={(e) => updateListing({ bedrooms: e.target.value || null })}
            placeholder="4 Bedrooms Detached"
          />
          <Input
            label="Item Code"
            value={listing.itemCode ?? ""}
            onChange={(e) => updateListing({ itemCode: e.target.value || null })}
            placeholder="VJ-LK-809"
          />
          <Input
            label="Developer Credit"
            value={listing.developerCredit}
            onChange={(e) => updateListing({ developerCredit: e.target.value })}
            placeholder="Pertinence Group"
          />
          <div className="sm:col-span-2">
            <Textarea
              label="Description"
              value={listing.description}
              onChange={(e) => updateListing({ description: e.target.value })}
              placeholder="Describe the property, amenities, and unique selling points..."
            />
          </div>
        </div>
      </Card>
    </div>
  );
}

function DropZone({ onBrowse }: { onBrowse: () => void }) {
  const [over, setOver] = useState(false);
  return (
    <button
      onClick={onBrowse}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        onBrowse();
      }}
      className={cn(
        "btn-press focus-ring flex h-52 w-full flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed transition-colors duration-200",
        over ? "border-gold-500 bg-gold-500/5" : "border-ink-300 bg-ink-50 hover:border-ink-400",
      )}
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-ink-100">
        <Upload className="h-5 w-5 text-ink-500" />
      </div>
      <div className="text-center">
        <p className="text-sm font-medium text-ink-700">Drop an eFlier here</p>
        <p className="mt-0.5 text-xs text-ink-500">PNG, JPEG or WebP · max 10MB</p>
      </div>
      <span className="flex items-center gap-1.5 text-xs font-medium text-gold-400">
        <Sparkles className="h-3.5 w-3.5" /> Click to browse
      </span>
    </button>
  );
}

function BulkMode({
  portfolio,
  search,
  setSearch,
  selectedRows,
  toggleRow,
  onImport,
  onExport,
  onLoadActive,
  onUpdateRow,
  onRemoveRow,
}: {
  portfolio: PropertyListing[];
  search: string;
  setSearch: (v: string) => void;
  selectedRows: Set<string>;
  toggleRow: (id: string) => void;
  onImport: () => void;
  onExport: () => void;
  onLoadActive: (item: PropertyListing) => void;
  onUpdateRow: (id: string, patch: Partial<PropertyListing>) => void;
  onRemoveRow: (id: string) => void;
}) {
  return (
    <Card className="overflow-hidden">
      <CardHeader>
        <div>
          <CardTitle>Portfolio Editor</CardTitle>
          <CardDescription>{portfolio.length} listing(s) · inline edit, import & export CSV.</CardDescription>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={onImport}>
            <FileUp className="h-4 w-4" /> Import
          </Button>
          <Button variant="secondary" size="sm" onClick={onExport} disabled={portfolio.length === 0}>
            <Download className="h-4 w-4" /> Export
          </Button>
        </div>
      </CardHeader>

      <div className="flex items-center gap-3 border-y border-ink-200 px-5 py-3">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-500" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search portfolio..."
            className="input-base pl-9"
          />
        </div>
        {selectedRows.size > 0 && (
          <Badge variant="accent" dot>{selectedRows.size} selected</Badge>
        )}
      </div>

      {portfolio.length === 0 ? (
        <EmptyState
          icon={Table2}
          title="No listings yet"
          description="Import a CSV file or add listings to your portfolio to begin batch editing."
          action={
            <Button variant="secondary" onClick={onImport}>
              <FileUp className="h-4 w-4" /> Import CSV
            </Button>
          }
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-ink-200 text-xs uppercase tracking-wider text-ink-500">
                <th className="w-10 px-5 py-3" />
                <th className="px-2 py-3">Headline</th>
                <th className="px-2 py-3">Price</th>
                <th className="px-2 py-3">Location</th>
                <th className="px-2 py-3">Type</th>
                <th className="px-2 py-3">Item Code</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {portfolio.map((item) => (
                <tr key={item.id} className="border-b border-ink-200/60 transition-colors last:border-0 hover:bg-ink-50">
                  <td className="px-5 py-2.5">
                    <input
                      type="checkbox"
                      checked={selectedRows.has(item.id)}
                      onChange={() => toggleRow(item.id)}
                      className="h-4 w-4 accent-gold-500"
                      aria-label={`Select ${item.headline}`}
                    />
                  </td>
                  <td className="max-w-56 px-2 py-2.5">
                    <input
                      defaultValue={item.headline}
                      onBlur={(e) => onUpdateRow(item.id, { headline: e.target.value })}
                      className="w-full bg-transparent focus:outline-none"
                    />
                  </td>
                  <td className="px-2 py-2.5">
                    <input
                      defaultValue={item.price ?? ""}
                      onBlur={(e) => onUpdateRow(item.id, { price: e.target.value || null })}
                      className="w-28 bg-transparent font-mono text-xs focus:outline-none"
                    />
                  </td>
                  <td className="px-2 py-2.5">
                    <input
                      defaultValue={item.location ?? ""}
                      onBlur={(e) => onUpdateRow(item.id, { location: e.target.value || null })}
                      className="w-36 bg-transparent focus:outline-none"
                    />
                  </td>
                  <td className="px-2 py-2.5">
                    <select
                      defaultValue={item.propertyType}
                      onChange={(e) => onUpdateRow(item.id, { propertyType: e.target.value as PropertyType })}
                      className="bg-transparent focus:outline-none"
                    >
                      {PROPERTY_TYPES.map((t) => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  </td>
                  <td className="px-2 py-2.5 font-mono text-xs text-ink-500">{item.itemCode ?? "—"}</td>
                  <td className="px-5 py-2.5 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button variant="ghost" size="sm" onClick={() => onLoadActive(item)}>
                        <ArrowLeftRight className="h-3.5 w-3.5" /> Load
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onRemoveRow(item.id)}
                        className="text-ink-500 hover:text-danger-500"
                        aria-label={`Delete ${item.headline}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
