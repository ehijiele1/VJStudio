import { NextRequest, NextResponse } from "next/server";
import { isFirebaseAdminConfigured } from "@/lib/firebase/config";

export interface AuthContext {
  uid: string;
  email: string | null;
  token: string | null;
  devMode: boolean;
}

/**
 * Resolves the authenticated user for a request.
 * Production: verifies a Firebase ID token via the Admin SDK.
 * Dev/demo: when no Admin credentials are configured, requests pass through
 * (still rate-limited) so the local experience works without Firebase.
 * Returns null when authentication is required and unavailable.
 */
export async function resolveAuth(req: NextRequest): Promise<AuthContext | null> {
  const authHeader = req.headers.get("authorization");
  const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;

  if (!isFirebaseAdminConfigured()) {
    return { uid: "dev", email: null, token, devMode: true };
  }

  if (!token) return null;

  try {
    const { verifyIdToken } = await import("@/lib/firebase/admin");
    const decoded = await verifyIdToken(token);
    return { uid: decoded.uid, email: decoded.email ?? null, token, devMode: false };
  } catch {
    return null;
  }
}

export function unauthorized(): NextResponse {
  return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}

export function forbidden(message = "Forbidden"): NextResponse {
  return NextResponse.json({ error: message }, { status: 403 });
}
