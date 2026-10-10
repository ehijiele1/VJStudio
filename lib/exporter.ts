import JSZip from "jszip";
import type { PropertyListing } from "@/lib/types";
import type { CampaignMarketing } from "@/lib/store/CampaignStore";

export interface StudioExportBundle {
  listing?: PropertyListing;
  marketing?: CampaignMarketing;
  portfolio?: PropertyListing[];
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "listing";
}

function dataUrlToBlob(dataUrl: string): { blob: Blob; ext: string } {
  const [meta, b64] = dataUrl.split(",");
  const mime = /data:(.*?);/.exec(meta)?.[1] ?? "image/png";
  const ext =
    mime === "image/png" ? "png" : mime === "image/webp" ? "webp" : mime === "image/jpeg" || mime === "image/jpg" ? "jpg" : "img";
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return { blob: new Blob([bytes], { type: mime }), ext };
}

function csvCell(value: unknown): string {
  return `"${String(value ?? "").replace(/"/g, '""')}"`;
}

function portfolioCsv(items: PropertyListing[]): string {
  const headers = ["headline", "price", "location", "propertyType", "bedrooms", "itemCode", "developerCredit"];
  const rows = items.map((l) =>
    [
      l.headline,
      l.price ?? "",
      l.location ?? "",
      l.propertyType,
      l.bedrooms ?? "",
      l.itemCode ?? "",
      l.developerCredit,
    ]
      .map(csvCell)
      .join(","),
  );
  return [headers.join(","), ...rows].join("\n");
}

const PLATFORM_FILES = [
  { key: "linkedin", name: "linkedin.txt" },
  { key: "instagram", name: "instagram.txt" },
  { key: "facebook", name: "facebook.txt" },
  { key: "whatsappStatus", name: "whatsapp-status.txt" },
] as const;

export async function buildStudioZip(bundle: StudioExportBundle): Promise<JSZip> {
  const zip = new JSZip();
  const exportedAt = new Date().toISOString();

  if (bundle.listing || bundle.marketing) {
    const root = zip.folder("campaign");
    if (!root) throw new Error("Failed to build archive");
    root.file(
      "manifest.json",
      JSON.stringify(
        {
          app: "VannieJay Content Studio",
          exportedAt,
          listing: bundle.listing ?? null,
          marketing: bundle.marketing ?? null,
        },
        null,
        2,
      ),
    );

    if (bundle.marketing?.captions) {
      for (const platform of PLATFORM_FILES) {
        const text = bundle.marketing.captions[platform.key];
        if (text) root.file(`captions/${platform.name}`, text);
      }
    }
    if (bundle.marketing?.hashtags.length) {
      root.file("captions/hashtags.txt", bundle.marketing.hashtags.join("\n"));
    }
    if (bundle.marketing?.storyboardScenes.length) {
      root.file(
        "storyboard.json",
        JSON.stringify(bundle.marketing.storyboardScenes, null, 2),
      );
    }

    if (bundle.listing?.photos.length) {
      const photos = zip.folder("campaign/photos");
      if (photos) {
        bundle.listing.photos.forEach((src, i) => {
          if (!src.startsWith("data:")) return;
          try {
            const { blob, ext } = dataUrlToBlob(src);
            photos.file(`photo-${i + 1}.${ext}`, blob);
          } catch {
            /* skip unreadable photo */
          }
        });
      }
    }
  }

  if (bundle.portfolio?.length) {
    const root = zip.folder("portfolio");
    if (!root) throw new Error("Failed to build archive");
    root.file("summary.csv", portfolioCsv(bundle.portfolio));
    root.file(
      "manifest.json",
      JSON.stringify(
        { app: "VannieJay Content Studio", exportedAt, items: bundle.portfolio },
        null,
        2,
      ),
    );
  }

  return zip;
}

export async function downloadStudioZip(bundle: StudioExportBundle): Promise<void> {
  const zip = await buildStudioZip(bundle);
  const blob = await zip.generateAsync({ type: "blob" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `vanniejay-export-${Date.now()}.zip`;
  a.click();
  URL.revokeObjectURL(url);
}
