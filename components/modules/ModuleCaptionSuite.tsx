"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Sparkles, Copy, Check, Columns2, Linkedin, Instagram, Facebook, MessageCircle } from "lucide-react";
import { useCampaign } from "@/lib/store/CampaignStore";
import { generateCampaign, type GenerateResponse } from "@/lib/ai-service";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Select } from "@/components/ui/Field";
import { Skeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import type { MessageTone } from "@/lib/types";

const PLATFORMS = [
  { id: "linkedin", label: "LinkedIn", icon: Linkedin },
  { id: "instagram", label: "Instagram", icon: Instagram },
  { id: "facebook", label: "Facebook", icon: Facebook },
  { id: "whatsappStatus", label: "WhatsApp Status", icon: MessageCircle },
] as const;

const TONES: MessageTone[] = [
  "Premium & Aspirational",
  "Urgent Flash Sale",
  "Investor Focused",
  "Family Sanctuary",
];

export default function ModuleCaptionSuite() {
  const { listing, setCaptions, setHashtags } = useCampaign();
  const { toast } = useToast();
  const [tone, setTone] = useState<MessageTone>("Premium & Aspirational");
  const [compare, setCompare] = useState(false);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<GenerateResponse | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const ready = listing.headline.trim().length > 0;

  const handleGenerate = async () => {
    setLoading(true);
    try {
      const data = await generateCampaign({ ...listing, tone });
      setResults(data);
      setCaptions(data.captions);
      setHashtags(data.hashtags);
      toast("success", "Captions generated", `Tone: ${tone}`);
    } catch (err) {
      toast("error", "Generation failed", err instanceof Error ? err.message : "Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const copy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      setTimeout(() => setCopied(null), 1600);
    } catch {
      toast("error", "Copy failed", "Clipboard access was denied.");
    }
  };

  const compareTones = async () => {
    setLoading(true);
    try {
      const data = await generateCampaign({ ...listing, tone: "Premium & Aspirational" });
      setResults(data);
      setCompare(true);
      toast("success", "Tone comparison ready", "Review copy across psychological angles.");
    } catch (err) {
      toast("error", "Generation failed", err instanceof Error ? err.message : "Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (!ready) {
    return (
      <EmptyState
        icon={Sparkles}
        title="Enter a listing headline first"
        description="Head to Property Input and fill in at least a headline so we can craft platform-specific captions."
        className="h-full"
      />
    );
  }

  return (
    <div className="grid gap-6 p-6">
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Campaign Settings</CardTitle>
            <CardDescription>Choose the psychological tone that fits your audience.</CardDescription>
          </div>
          <Badge variant="accent" dot>Gemini AI</Badge>
        </CardHeader>
        <div className="flex flex-wrap items-end gap-4">
          <div className="w-64">
            <Select
              label="Message Tone"
              value={tone}
              onChange={(e) => setTone(e.target.value as MessageTone)}
              options={TONES.map((t) => ({ value: t, label: t }))}
            />
          </div>
          <div className="flex gap-2">
            <Button onClick={handleGenerate} loading={loading}>
              <Sparkles className="h-4 w-4" /> Generate Captions
            </Button>
            <Button variant="secondary" onClick={compareTones} loading={loading}>
              <Columns2 className="h-4 w-4" /> Compare Tones
            </Button>
          </div>
        </div>
      </Card>

      <AnimatePresence mode="wait">
        {loading ? (
          <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="grid gap-4 md:grid-cols-2">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="space-y-2">
                <Skeleton className="h-6 w-32" />
                <Skeleton className="h-40" />
              </div>
            ))}
          </motion.div>
        ) : results ? (
          <motion.div key="results" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            {compare && (
              <div className="mb-4 flex flex-wrap gap-2">
                {TONES.map((t) => (
                  <button
                    key={t}
                    onClick={() => setTone(t)}
                    className={cn(
                      "btn-press focus-ring rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                      tone === t
                        ? "border-gold-500/40 bg-gold-500/10 text-gold-400"
                        : "border-ink-200 text-ink-500 hover:text-ink-700",
                    )}
                  >
                    {t}
                  </button>
                ))}
              </div>
            )}
            <div className="grid gap-4 md:grid-cols-2">
              {PLATFORMS.map((platform) => {
                const text = results.captions[platform.id];
                return (
                  <Card key={platform.id} className="flex flex-col">
                    <CardHeader>
                      <div className="flex items-center gap-2">
                        <platform.icon className="h-4 w-4 text-ink-500" strokeWidth={1.75} />
                        <CardTitle>{platform.label}</CardTitle>
                      </div>
                      <button
                        onClick={() => copy(platform.id, text)}
                        className="btn-press focus-ring flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-ink-600 transition-colors hover:bg-ink-100 hover:text-ink-800"
                      >
                        {copied === platform.id ? <Check className="h-3.5 w-3.5 text-success-500" /> : <Copy className="h-3.5 w-3.5" />}
                        {copied === platform.id ? "Copied" : "Copy"}
                      </button>
                    </CardHeader>
                    <p className="whitespace-pre-wrap text-sm leading-relaxed text-ink-600">{text}</p>
                    <div className="mt-auto flex flex-wrap gap-1.5 pt-4">
                      {results.hashtags.slice(0, 6).map((tag) => (
                        <span key={tag} className="rounded-full bg-ink-50 px-2 py-0.5 text-[11px] text-ink-500">{tag}</span>
                      ))}
                    </div>
                  </Card>
                );
              })}
            </div>
            <Card className="mt-4">
              <CardHeader>
                <CardTitle>Hashtag Bundle</CardTitle>
                <button
                  onClick={() => copy("hashtags", results.hashtags.join(" "))}
                  className="btn-press focus-ring flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-ink-600 transition-colors hover:bg-ink-100 hover:text-ink-800"
                >
                  {copied === "hashtags" ? <Check className="h-3.5 w-3.5 text-success-500" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied === "hashtags" ? "Copied" : "Copy all"}
                </button>
              </CardHeader>
              <div className="flex flex-wrap gap-2">
                {results.hashtags.map((tag) => (
                  <Badge key={tag} variant="accent">#{tag.replace(/^#/, "")}</Badge>
                ))}
              </div>
            </Card>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
