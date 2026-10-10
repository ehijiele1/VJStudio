import { drawWrappedText } from "@/lib/canvasText";

export type AspectRatioKey = "1:1" | "4:5" | "9:16" | "16:9";

export const RATIO_SIZES: Record<AspectRatioKey, { width: number; height: number; label: string }> = {
  "1:1": { width: 1080, height: 1080, label: "Square" },
  "4:5": { width: 1080, height: 1350, label: "Portrait" },
  "9:16": { width: 1080, height: 1920, label: "Story" },
  "16:9": { width: 1920, height: 1080, label: "Landscape" },
};

export interface OverlayConfig {
  headline: string;
  priceLine: string;
  creditLine: string;
  banner: string;
  bannerColor: string;
  barColor: string;
  showPrice: boolean;
  logoDataUrl?: string;
  logoOpacity?: number;
  logoSize?: number;
}

const BANNER_COLORS: Record<string, string> = {
  "#dc2626": "DISTRESS SALE",
  "#f59e0b": "JUST LISTED",
  "#059669": "UNDER OFFER",
  "#2563eb": "NEW RELEASE",
};

async function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not load image"));
    img.src = src;
  });
}

export async function renderPicture(
  photoSrc: string,
  ratio: AspectRatioKey,
  config: OverlayConfig,
): Promise<string> {
  const { width, height } = RATIO_SIZES[ratio];
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas not supported");

  const img = await loadImage(photoSrc);

  // Cover-fit draw
  const scale = Math.max(width / img.width, height / img.height);
  const sw = width / scale;
  const sh = height / scale;
  const sx = (img.width - sw) / 2;
  const sy = (img.height - sh) / 2;
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, width, height);

  // Slight dark gradient at bottom for legibility (functional, subtle)
  const grad = ctx.createLinearGradient(0, height * 0.55, 0, height);
  grad.addColorStop(0, "rgba(0,0,0,0)");
  grad.addColorStop(1, "rgba(0,0,0,0.75)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, height * 0.55, width, height * 0.45);

  // Banner badge (top-left)
  if (config.banner) {
    const label = BANNER_COLORS[config.banner] ?? config.banner;
    const badgeH = Math.round(height * 0.055);
    ctx.font = `700 ${Math.round(badgeH * 0.42)}px "Inter", sans-serif`;
    const badgeW = ctx.measureText(label).width + badgeH * 1.2;
    ctx.fillStyle = config.banner;
    ctx.beginPath();
    ctx.roundRect(badgeH * 0.25, badgeH * 0.3, badgeW, badgeH, badgeH * 0.2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    drawWrappedText(ctx, label, badgeH * 0.25 + badgeH * 0.6, badgeH * 0.3 + badgeH * 0.28, badgeW, 1, "left");
  }

  // Bottom text bar
  const barH = config.showPrice ? Math.round(height * 0.22) : Math.round(height * 0.18);
  ctx.fillStyle = config.barColor;
  ctx.globalAlpha = 0.9;
  ctx.fillRect(0, height - barH, width, barH);
  ctx.globalAlpha = 1;

  const pad = Math.round(width * 0.05);
  const innerW = width - pad * 2;

  ctx.textBaseline = "top";
  ctx.fillStyle = "#ffffff";
  ctx.font = `600 ${Math.round(height * 0.032)}px "Inter", sans-serif`;
  const lineH = drawWrappedText(ctx, config.headline, pad, height - barH + pad * 0.7, innerW, 2, "left");

  let yCursor = height - barH + pad * 0.7 + lineH + pad * 0.5;

  if (config.showPrice && config.priceLine) {
    ctx.fillStyle = config.barColor === "#09090b" ? "#fbbf24" : "#ffffff";
    ctx.font = `700 ${Math.round(height * 0.04)}px "Inter", sans-serif`;
    drawWrappedText(ctx, config.priceLine, pad, yCursor, innerW, 1, "left");
    yCursor += Math.round(height * 0.05);
  }

  if (config.creditLine) {
    ctx.fillStyle = "rgba(255,255,255,0.8)";
    ctx.font = `500 ${Math.round(height * 0.02)}px "Inter", sans-serif`;
    drawWrappedText(ctx, config.creditLine, pad, yCursor, innerW, 1, "left");
  }

  // Logo watermark
  if (config.logoDataUrl) {
    try {
      const logo = await loadImage(config.logoDataUrl);
      const logoSize = config.logoSize ?? 18;
      const logoOpacity = config.logoOpacity ?? 0.85;
      const logoW = Math.round(width * (logoSize / 100));
      const logoH = Math.round((logoW * logo.height) / logo.width);
      const lx = width - logoW - pad;
      const ly = height - barH - logoH - pad * 0.6;
      ctx.globalAlpha = logoOpacity;
      ctx.drawImage(logo, lx, ly, logoW, logoH);
      ctx.globalAlpha = 1;
    } catch {
      /* ignore broken logo */
    }
  }

  return canvas.toDataURL("image/png");
}

export async function downloadDataUrl(dataUrl: string, filename: string) {
  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = filename;
  link.click();
}
