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

  if (isProtected && !session) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if ((pathname === "/login" || pathname === "/register") && session) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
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
    "/login",
    "/register",
  ],
};
