import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const PROTECTED_PREFIXES = [
  "/dashboard",
  "/classroom",
  "/attendance",
  "/gradebook",
  "/maestro-snap",
  "/assessments",
  "/maestro-docs",
  "/lesson-planner",
  "/calendar",
  "/reports",
  "/notifications",
  "/profile",
  "/subscription",
  "/settings",
  "/offline-center",
  "/api/photos",
];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const session = request.cookies.get("maestro_session")?.value;
  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
  const isReadRequest =
    request.method === "GET" || request.method === "HEAD";

  // Server Actions POST to the current page. A proxy redirect turns that
  // fetch into HTML and crashes the page after login or logout.
  if (!isReadRequest) {
    return NextResponse.next();
  }

  if (isProtected && !session) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/classroom/:path*",
    "/attendance/:path*",
    "/gradebook/:path*",
    "/maestro-snap/:path*",
    "/assessments/:path*",
    "/maestro-docs/:path*",
    "/lesson-planner/:path*",
    "/calendar/:path*",
    "/reports/:path*",
    "/notifications/:path*",
    "/profile/:path*",
    "/subscription/:path*",
    "/settings/:path*",
    "/offline-center/:path*",
    "/api/photos/:path*",
  ],
};
