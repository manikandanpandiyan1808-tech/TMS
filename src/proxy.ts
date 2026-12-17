import { NextResponse, type NextRequest } from "next/server";
import { AUTH_COOKIE_NAME, verifyAuthToken } from "@/lib/auth";

const AUTH_PAGES = ["/ui/login", "/ui/signup"];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const cookieToken = request.cookies.get(AUTH_COOKIE_NAME)?.value;
  const authHeader = request.headers.get("authorization");
  const bearerToken = authHeader?.toLowerCase().startsWith("bearer ")
    ? authHeader.slice(7).trim()
    : null;
  const token = cookieToken || bearerToken;
  const session = await verifyAuthToken(token);

  // Protect admin pages
  if (pathname === "/ui/admin" || pathname.startsWith("/ui/admin/")) {
    if (!session) {
      const loginUrl = new URL("/ui/login", request.url);
      if (token) loginUrl.searchParams.set("expired", "1");
      return NextResponse.redirect(loginUrl);
    }
    return NextResponse.next();
  }

  // Protect admin API routes
  if (pathname.startsWith("/api/admin/")) {
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.next();
  }

  // Staff management uses /api/auth/signup for GET/PATCH/DELETE.
  // POST stays public because it is also used by the public signup page.
  if (pathname === "/api/auth/signup" && request.method !== "POST") {
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.next();
  }

  // Send already-authenticated users away from login/signup pages
  if (AUTH_PAGES.includes(pathname) && session) {
    return NextResponse.redirect(new URL("/ui/admin", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/ui/admin",
    "/ui/admin/:path*",
    "/ui/login",
    "/ui/signup",
    "/api/admin/:path*",
    "/api/auth/signup",
  ],
};
