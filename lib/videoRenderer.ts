import type { PanDirection } from "@/lib/types";

export interface ReelScene {
  imageIndex: number;
  durationSeconds: number;
  panDirection: PanDirection;
  overlayText: string;
}

const WIDTH = 1080;
const HEIGHT = 1920;
const FPS = 30;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not load image"));
    img.src = src;
  });
}

function drawFrame(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  progress: number,
  direction: PanDirection,
) {
  ctx.fillStyle = "#09090b";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  const baseScale = Math.max(WIDTH / img.width, HEIGHT / img.height);
  const MAX_ZOOM = 1.18;
  const zoom = baseScale * (1 + (MAX_ZOOM - 1) * progress);
  const maxX = (WIDTH - img.width * zoom) / 2;

  let dx = 0;
  let dy = 0;
  let sx = baseScale;

  switch (direction) {
    case "zoom-in":
      sx = zoom;
      break;
    case "zoom-out":
      sx = baseScale * (MAX_ZOOM - (MAX_ZOOM - 1) * progress);
      break;
    case "pan-left":
      sx = baseScale * MAX_ZOOM;
      dx = -maxX * progress;
      dy = (HEIGHT - img.height * sx) / 2;
      break;
    case "pan-right":
      sx = baseScale * MAX_ZOOM;
      dx = maxX * progress;
      dy = (HEIGHT - img.height * sx) / 2;
      break;
  }

  const dw = img.width * sx;
  const dh = img.height * sx;
  ctx.drawImage(img, dx, dy, dw, dh);

  // Subtle bottom gradient for overlay legibility
  const grad = ctx.createLinearGradient(0, HEIGHT * 0.6, 0, HEIGHT);
  grad.addColorStop(0, "rgba(0,0,0,0)");
  grad.addColorStop(1, "rgba(0,0,0,0.7)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, HEIGHT * 0.6, WIDTH, HEIGHT * 0.4);
}

export async function renderReel(
  scenes: ReelScene[],
  imageSources: string[],
  onProgress?: (pct: number) => void,
): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas not supported");

  const images = await Promise.all(
    scenes.map((s) => {
      const src = imageSources[s.imageIndex];
      if (!src) throw new Error(`Scene references missing image #${s.imageIndex}`);
      return loadImage(src);
    }),
  );

  const totalFrames = scenes.reduce((acc, s) => acc + Math.round(s.durationSeconds * FPS), 0);
  const stream = canvas.captureStream(FPS);
  const recorder = new MediaRecorder(stream, {
    mimeType: MediaRecorder.isTypeSupported("video/mp4") ? "video/mp4" : "video/webm",
    videoBitsPerSecond: 8_000_000,
  });
  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };
  const done = new Promise<Blob>((resolve) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: recorder.mimeType }));
  });

  recorder.start();
  let frame = 0;

  for (const scene of scenes) {
    const sceneFrames = Math.round(scene.durationSeconds * FPS);
    const img = images[scenes.indexOf(scene)];
    for (let f = 0; f < sceneFrames; f++) {
      const progress = sceneFrames <= 1 ? 0 : f / (sceneFrames - 1);
      drawFrame(ctx, img, progress, scene.panDirection);

      // Overlay text
      if (scene.overlayText) {
        ctx.fillStyle = "#ffffff";
        ctx.font = "700 56px 'Inter', sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "bottom";
        const words = scene.overlayText.split(/\s+/);
        const lines: string[] = [];
        let line = "";
        for (const w of words) {
          if (ctx.measureText(line + " " + w).width > 960) {
            lines.push(line);
            line = w;
          } else {
            line = line ? line + " " + w : w;
          }
        }
        if (line) lines.push(line);
        const startY = HEIGHT - 220;
        lines.slice(-3).forEach((l, i) => {
          const y = startY - (lines.slice(-3).length - 1 - i) * 66;
          ctx.fillText(l, WIDTH / 2, y);
        });
      }

      frame++;
      if (frame % 15 === 0) onProgress?.(Math.round((frame / totalFrames) * 100));
      await new Promise((r) => setTimeout(r, 1000 / FPS));
    }
  }

  recorder.stop();
  return done;
}
