import { NextResponse } from "next/server";
import { jwtVerify } from "jose";

const ADMIN_PREFIX = "/admin";
const PUBLIC_ROUTES = ["/", "/login", "/signup"];

function isPublic(pathname) {
  return PUBLIC_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );
}

function requiresAuth(pathname) {
  return (
    pathname === "/dashboard" ||
    pathname.startsWith("/dashboard/") ||
    pathname.startsWith("/allocations") ||
    pathname.startsWith("/maintenance") ||
    pathname.startsWith(ADMIN_PREFIX)
  );
}

export async function proxy(request) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get("assetflow_session")?.value;

  let userId = null;
  let role = null;

  if (token) {
    try {
      const secret = new TextEncoder().encode(process.env.AUTH_SECRET);
      const { payload } = await jwtVerify(token, secret);
      userId = payload.userId || null;
      role = payload.role || null;
    } catch {
      // Invalid/expired token is treated as unauthenticated.
    }
  }

  const isAuthenticated = Boolean(userId);

  // Already signed-in users do not need to see auth pages.
  if (isPublic(pathname) && isAuthenticated) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  // Protect authenticated routes.
  if (requiresAuth(pathname) && !isAuthenticated) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  // The admin area is restricted to ADMIN users.
  if (pathname.startsWith(ADMIN_PREFIX) && role !== "ADMIN") {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    // Run on all routes except API handlers and static/metadata assets.
    "/((?!api|_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt).*)",
  ],
};