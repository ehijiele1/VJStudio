import { NextResponse, type NextRequest } from "next/server";

const PUBLIC_PATHS = ["/", "/api/health"];

function isPublic(pathname: string): boolean {
  return (
    PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(p)) ||
    pathname.startsWith("/api/gemini")
  );
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // All API routes except public health + Gemini helpers require an
  // Authorization bearer token.
  if (pathname.startsWith("/api") && !isPublic(pathname)) {
    const authHeader = req.headers.get("authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  // Standard security headers already set globally via next.config.ts.
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|logo.png).*)"],
};
