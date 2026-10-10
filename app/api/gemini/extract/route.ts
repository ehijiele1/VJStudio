import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { GoogleGenAI } from "@google/genai";
import { SYSTEM_PROMPT_A, MODEL_PRIMARY, MODEL_FALLBACKS } from "@/lib/prompts";
import { rateLimit, rateLimitKey } from "@/lib/security/rate-limiter";
import { resolveAuth, unauthorized } from "@/lib/auth-server";

const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10MB

const bodySchema = z.object({
  base64Image: z.string().min(1, "Image payload is required"),
  fileName: z.string().max(200).optional(),
});

function assertValidImage(base64: string): { ok: boolean; error?: string } {
  const match = /^data:(image\/(png|jpeg|webp));base64,/.exec(base64);
  if (!match) return { ok: false, error: "Unsupported image type. Use PNG, JPEG, or WebP." };
  const sizeBytes = Math.round((base64.length - base64.indexOf(",") - 1) * 0.75);
  if (sizeBytes > MAX_IMAGE_BYTES) return { ok: false, error: "Image exceeds 10MB limit." };
  return { ok: true };
}

export async function POST(req: NextRequest) {
  const auth = await resolveAuth(req);
  if (!auth) return unauthorized();

  const limited = await rateLimit(rateLimitKey(auth.uid, "gemini/extract"), { limit: 30 });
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

  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid request." }, { status: 400 });
  }

  const validation = assertValidImage(parsed.data.base64Image);
  if (!validation.ok) {
    return NextResponse.json({ error: validation.error }, { status: 400 });
  }

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  const models = [MODEL_PRIMARY, ...MODEL_FALLBACKS];
  let lastError: unknown = null;

  for (const model of models) {
    try {
      const result = await ai.models.generateContent({
        model,
        contents: [
          {
            role: "user",
            parts: [
              { text: SYSTEM_PROMPT_A },
              { inlineData: { mimeType: "image/png", data: parsed.data.base64Image.split(",")[1] } },
            ],
          },
        ],
        config: { responseMimeType: "application/json" },
      });

      const text = result.text ?? "";
      const cleaned = text.replace(/```json|```/g, "").trim();
      const extracted = JSON.parse(cleaned);

      return NextResponse.json({
        price: extracted.price ?? null,
        location: extracted.location ?? null,
        propertyType: extracted.propertyType ?? null,
        bedrooms: extracted.bedrooms ?? null,
        itemCode: extracted.itemCode ?? null,
        headline: extracted.headline ?? null,
        developerCredit: extracted.developerCredit ?? null,
        description: extracted.description ?? null,
        extractionNote: extracted.extractionNote ?? "Extraction completed.",
        model,
      });
    } catch (err) {
      lastError = err;
      console.warn(`[extract] model ${model} failed:`, err instanceof Error ? err.message : err);
    }
  }

  console.error("[extract] all models failed:", lastError);
  return NextResponse.json({ error: "AI extraction failed. Please try again." }, { status: 502 });
}
