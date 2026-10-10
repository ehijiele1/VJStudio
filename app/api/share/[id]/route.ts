import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { isFirebaseAdminConfigured } from "@/lib/firebase/config";

type RouteCtx = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, ctx: RouteCtx) {
  const { id } = await ctx.params;
  const token = req.nextUrl.searchParams.get("token");
  if (!token) {
    return NextResponse.json({ error: "Missing access token" }, { status: 400 });
  }
  if (!isFirebaseAdminConfigured()) {
    // Dev/demo fallback: the client resolves links from local storage.
    return NextResponse.json({ error: "Not available in dev mode" }, { status: 404 });
  }

  try {
    const { getAdminDb } = await import("@/lib/firebase/admin");
    const snap = await getAdminDb().doc(`share-links/${id}`).get();
    if (!snap.exists) {
      return NextResponse.json({ error: "Share link not found" }, { status: 404 });
    }
    const data = snap.data() ?? {};
    if (data.status !== "active") {
      return NextResponse.json({ error: "This link has been revoked" }, { status: 410 });
    }
    if (data.token !== token) {
      return NextResponse.json({ error: "Invalid access token" }, { status: 403 });
    }
    if (typeof data.expiresAt === "number" && Date.now() > data.expiresAt) {
      return NextResponse.json({ error: "This link has expired" }, { status: 410 });
    }
    return NextResponse.json({
      headline: data.headline ?? "",
      itemCode: data.itemCode ?? null,
      snapshot: data.snapshot ?? null,
    });
  } catch {
    return NextResponse.json({ error: "Failed to load share link" }, { status: 500 });
  }
}

const feedbackSchema = z.object({
  decision: z.enum(["approved", "request-changes"]),
  comment: z.string().max(2000).default(""),
});

export async function POST(req: NextRequest, ctx: RouteCtx) {
  const { id } = await ctx.params;
  const token = req.nextUrl.searchParams.get("token");
  if (!token) {
    return NextResponse.json({ error: "Missing access token" }, { status: 400 });
  }

  let json: unknown;
  try {
    json = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  const parsed = feedbackSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid feedback." }, { status: 400 });
  }

  if (!isFirebaseAdminConfigured()) {
    return NextResponse.json({ error: "Not available in dev mode" }, { status: 404 });
  }

  try {
    const { getAdminDb } = await import("@/lib/firebase/admin");
    const { FieldValue } = await import("firebase-admin/firestore");
    const db = getAdminDb();
    const snap = await db.doc(`share-links/${id}`).get();
    if (!snap.exists) {
      return NextResponse.json({ error: "Share link not found" }, { status: 404 });
    }
    const data = snap.data() ?? {};
    if (data.status !== "active" || data.token !== token) {
      return NextResponse.json({ error: "Link unavailable" }, { status: 403 });
    }
    const workspaceId = data.workspaceId as string;
    await db.collection(`workspaces/${workspaceId}/share-feedback`).add({
      shareLinkId: id,
      decision: parsed.data.decision,
      comment: parsed.data.comment,
      submittedAt: FieldValue.serverTimestamp(),
    });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Failed to save feedback" }, { status: 500 });
  }
}
