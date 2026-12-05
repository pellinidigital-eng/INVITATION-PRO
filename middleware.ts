import { NextRequest, NextResponse } from "next/server";
import { ACCESS_COOKIE_NAME, commerceEntryUrl, toolAccessUnavailable, verifySessionCookie } from "@/lib/protected-access";

const PUBLIC_PATHS = new Set(["/access", "/access-denied"]);

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // The share handler verifies the current purchase before reading or storing the request.
  if (((pathname === "/api/share" || /^\/api\/rsvp\/[A-Za-z0-9_-]{16}$/.test(pathname)) && request.method === "POST") || PUBLIC_PATHS.has(pathname) || /^\/media\/[A-Za-z0-9_-]{16}\/(?:image-[0-5]|logo|video|music|theme-art|theme-badge|theme-character)$/.test(pathname) || /^\/(?:demo|invite|i)\/[^/]+$/u.test(pathname) || /^\/(?:openings|templates)\/[^/]+\.webp$/u.test(pathname)) {
    return NextResponse.next();
  }

  const cookie = request.cookies.get(ACCESS_COOKIE_NAME)?.value;

  if (!cookie) {
    return denyAccess(request);
  }

  const verified = await verifySessionCookie(cookie);

  if (!verified.ok) {
    if (verified.reason === "grant_unavailable") return toolAccessUnavailable();
    if (verified.reason === "legacy_session" && request.method === "GET" && pathname === "/") {
      const entry = commerceEntryUrl();
      if (entry) return NextResponse.redirect(entry, { status: 303, headers: { "Cache-Control": "no-store" } });
    }
    return denyAccess(request);
  }

  return NextResponse.next();
}

function denyAccess(request: NextRequest) {
  if (request.nextUrl.pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Accesso richiesto." }, { status: 401, headers: { "Cache-Control": "no-store" } });
  }

  const url = request.nextUrl.clone();

  url.pathname = "/access-denied";
  url.search = "";

  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|icon.svg|manifest.webmanifest).*)"]
};
