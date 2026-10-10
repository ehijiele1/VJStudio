"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Clapperboard, Play, Plus, Trash2, Download } from "lucide-react";
import { useCampaign } from "@/lib/store/CampaignStore";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Input, Select } from "@/components/ui/Field";
import { EmptyState } from "@/components/ui/EmptyState";
import { useToast } from "@/components/ui/toast";
import { renderReel, type ReelScene } from "@/lib/videoRenderer";
import type { PanDirection } from "@/lib/types";

const DIRECTIONS: { value: PanDirection; label: string }[] = [
  { value: "zoom-in", label: "Zoom In" },
  { value: "zoom-out", label: "Zoom Out" },
  { value: "pan-left", label: "Pan Left" },
  { value: "pan-right", label: "Pan Right" },
];

function emptyScene(imageIndex = 0): ReelScene {
  return { imageIndex, durationSeconds: 3, panDirection: "zoom-in", overlayText: "" };
}

export default function ModuleVideoGenerator() {
  const { listing, setStoryboardScenes } = useCampaign();
  const { toast } = useToast();
  const photos = listing.photos;

  const [scenes, setScenes] = useState<ReelScene[]>([emptyScene()]);
  const [rendering, setRendering] = useState(false);
  const [progress, setProgress] = useState(0);

  const commitScenes = (next: ReelScene[]) => {
    setScenes(next);
    setStoryboardScenes(
      next.map((s, i) => ({
        sceneNumber: i + 1,
        imageIndex: s.imageIndex,
        durationSeconds: s.durationSeconds,
        panDirection: s.panDirection,
        overlayText: s.overlayText,
        voiceoverNote: "",
      })),
    );
  };

  const updateScene = (index: number, patch: Partial<ReelScene>) => {
    commitScenes(scenes.map((s, i) => (i === index ? { ...s, ...patch } : s)));
  };

  const removeScene = (index: number) => {
    if (scenes.length > 1) commitScenes(scenes.filter((_, i) => i !== index));
  };

  const addScene = () => {
    commitScenes([...scenes, emptyScene(scenes.length % photos.length)]);
  };

  const handleRender = async () => {
    if (photos.length === 0) {
      toast("error", "No photos", "Add property photos to build the reel.");
      return;
    }
    setRendering(true);
    setProgress(0);
    try {
      const blob = await renderReel(scenes, photos, setProgress);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "vanniejay-reel.mp4";
      a.click();
      URL.revokeObjectURL(url);
      toast("success", "Reel exported", "Video render complete.");
    } catch (err) {
      toast("error", "Render failed", err instanceof Error ? err.message : "Please try again.");
    } finally {
      setRendering(false);
    }
  };

  return (
    <div className="grid gap-6 p-6 xl:grid-cols-3">
      <Card className="xl:col-span-2">
        <CardHeader>
          <div>
            <CardTitle>Storyboard Scenes</CardTitle>
            <CardDescription>Sequence Ken Burns motions across your photos.</CardDescription>
          </div>
          <Badge variant="accent" dot>9:16 Vertical</Badge>
        </CardHeader>

        {photos.length === 0 ? (
          <EmptyState
            icon={Clapperboard}
            title="Add property photos first"
            description="Head to Picture Studio to upload photos, then return to script your reel."
          />
        ) : (
          <div className="space-y-3">
            <AnimatePresence initial={false}>
              {scenes.map((scene, i) => (
                <motion.div
                  key={i}
                  layout
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -12 }}
                  transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                  className="flex items-start gap-3 rounded-xl border border-ink-200 bg-ink-50 p-3"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-ink-100 text-sm font-semibold text-ink-600">
                    {i + 1}
                  </div>
                  <div className="grid flex-1 gap-3 sm:grid-cols-2">
                    <Select
                      label="Photo"
                      value={String(scene.imageIndex)}
                      onChange={(e) => updateScene(i, { imageIndex: Number(e.target.value) })}
                      options={photos.map((_, p) => ({ value: String(p), label: `Photo ${p + 1}` }))}
                    />
                    <Select
                      label="Motion"
                      value={scene.panDirection}
                      onChange={(e) => updateScene(i, { panDirection: e.target.value as PanDirection })}
                      options={DIRECTIONS}
                    />
                    <Input
                      label="Duration (s)"
                      type="number"
                      min={2}
                      max={10}
                      value={scene.durationSeconds}
                      onChange={(e) => updateScene(i, { durationSeconds: Number(e.target.value) })}
                    />
                    <Input
                      label="Overlay text"
                      value={scene.overlayText}
                      onChange={(e) => updateScene(i, { overlayText: e.target.value })}
                      placeholder="Optional text overlay"
                    />
                  </div>
                  <button
                    onClick={() => removeScene(i)}
                    disabled={scenes.length === 1}
                    className="btn-press focus-ring mt-6 rounded-md p-1.5 text-ink-500 hover:bg-ink-100 hover:text-danger-500 disabled:opacity-30"
                    aria-label={`Remove scene ${i + 1}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </motion.div>
              ))}
            </AnimatePresence>
            <Button
              variant="secondary"
              className="w-full"
              onClick={addScene}
            >
              <Plus className="h-4 w-4" /> Add scene
            </Button>
          </div>
        )}
      </Card>

      <Card className="xl:col-span-1">
        <CardHeader>
          <CardTitle>Export</CardTitle>
          <CardDescription>{scenes.reduce((a, s) => a + s.durationSeconds, 0)}s total runtime</CardDescription>
        </CardHeader>
        <div className="space-y-4">
          <Button onClick={handleRender} loading={rendering} disabled={photos.length === 0} className="w-full">
            <Download className="h-4 w-4" /> {rendering ? `Rendering ${progress}%` : "Export Reel Video"}
          </Button>
          {rendering && (
            <div className="h-1.5 overflow-hidden rounded-full bg-ink-200">
              <motion.div className="h-full bg-gold-500" animate={{ width: `${progress}%` }} transition={{ duration: 0.2 }} />
            </div>
          )}
          <div className="rounded-lg border border-ink-200 bg-ink-50 p-3 text-xs text-ink-500">
            <p className="flex items-center gap-2 font-medium text-ink-600">
              <Play className="h-3.5 w-3.5" /> Render tips
            </p>
            <ul className="mt-2 list-inside list-disc space-y-1">
              <li>Keep each scene 2–5s for social pacing</li>
              <li>Export downloads as MP4 (WebM fallback)</li>
              <li>Best delivered via WhatsApp Status & Reels</li>
            </ul>
          </div>
        </div>
      </Card>
    </div>
  );
}
