import type { PropertyListing, PlatformCaptions, StoryboardScene } from "@/lib/types";
import { isFirebaseConfigured } from "@/lib/firebase/config";
import { getAuthClient } from "@/lib/firebase/client";

export interface GenerateResponse {
  captions: PlatformCaptions;
  hashtags: string[];
  pictureOverlayText: {
    headline: string;
    priceLine: string;
    creditLine: string;
  };
  videoStoryboard: {
    scenes: StoryboardScene[];
    musicMoodSuggestion: string;
  };
}

export interface ExtractResponse {
  price: string | null;
  location: string | null;
  propertyType: string | null;
  bedrooms: string | null;
  itemCode: string | null;
  headline: string | null;
  developerCredit: string | null;
  description: string | null;
  extractionNote: string;
  model?: string;
}

async function authHeaders(): Promise<Record<string, string>> {
  if (!isFirebaseConfigured()) return {};
  try {
    const token = await getAuthClient().currentUser?.getIdToken();
    return token ? { Authorization: `Bearer ${token}` } : {};
  } catch {
    return {};
  }
}

export async function extractFlier(base64Image: string, fileName?: string): Promise<ExtractResponse> {
  const res = await fetch("/api/gemini/extract", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(await authHeaders()) },
    body: JSON.stringify({ base64Image, fileName }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? "Extraction failed");
  return data as ExtractResponse;
}

export async function generateCampaign(listing: PropertyListing): Promise<GenerateResponse> {
  const res = await fetch("/api/gemini/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(await authHeaders()) },
    body: JSON.stringify(listing),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? "Generation failed");
  return data as GenerateResponse;
}
