import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { GoogleGenAI } from "@google/genai";
import { SYSTEM_PROMPT_B, MODEL_PRIMARY, MODEL_FALLBACKS } from "@/lib/prompts";
import { rateLimit, rateLimitKey } from "@/lib/security/rate-limiter";
import { resolveAuth, unauthorized } from "@/lib/auth-server";

const listingSchema = z.object({
  id: z.string().optional(),
  headline: z.string().min(1).max(300),
  price: z.string().nullable().optional(),
  location: z.string().nullable().optional(),
  propertyType: z.enum(["Duplex", "Bungalow", "Terrace", "Land", "Commercial", "Apartment"]),
  bedrooms: z.string().nullable().optional(),
  itemCode: z.string().nullable().optional(),
  developerCredit: z.string().default(""),
  description: z.string().max(2000).default(""),
  photos: z.array(z.string()).max(12).default([]),
  showPrice: z.boolean().default(true),
  tone: z.enum(["Premium & Aspirational", "Urgent Flash Sale", "Investor Focused", "Family Sanctuary"]),
  targetPlatform: z.string().default("All Platforms"),
  businessName: z.string().default("VannieJay Business Services"),
});

export async function POST(req: NextRequest) {
  const auth = await resolveAuth(req);
  if (!auth) return unauthorized();

  const limited = await rateLimit(rateLimitKey(auth.uid, "gemini/generate"), { limit: 30 });
  if (!limited.success) {
    return NextResponse.json({ error: "Rate limit exceeded. Try again shortly." }, { status: 429 });
  }

  if (!process.env.GEMINI_API_KEY) {
    return NextResponse.json({ error: "AI service is not configured." }, { status: 503 });
  }

  let json: unknown;
  try {
    json = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = listingSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid listing." }, { status: 400 });
  }

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  const models = [MODEL_PRIMARY, ...MODEL_FALLBACKS];
  let lastError: unknown = null;

  const payload = { ...parsed.data, businessName: parsed.data.businessName };

  for (const model of models) {
    try {
      const result = await ai.models.generateContent({
        model,
        contents: [
          {
            role: "user",
            parts: [
              { text: SYSTEM_PROMPT_B },
              { text: `LISTING:\n${JSON.stringify(payload)}` },
            ],
          },
        ],
        config: { responseMimeType: "application/json" },
      });

      const text = result.text ?? "";
      const cleaned = text.replace(/```json|```/g, "").trim();
      const data = JSON.parse(cleaned);

      return NextResponse.json({
        captions: data.captions,
        hashtags: data.hashtags ?? [],
        pictureOverlayText: data.pictureOverlayText,
        videoStoryboard: data.videoStoryboard,
        model,
      });
    } catch (err) {
      lastError = err;
      console.warn(`[generate] model ${model} failed:`, err instanceof Error ? err.message : err);
    }
  }

  console.error("[generate] all models failed:", lastError);
  return NextResponse.json({ error: "AI generation failed. Please try again." }, { status: 502 });
}
