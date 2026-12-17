import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySession } from "@/lib/session";

/**
 * Fast, optimistic gate: signed-out visitors to /admin are sent to the login page before anything renders.
 * This is NOT the security boundary. Every admin page and action re-checks with requireAdmin().
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname === "/admin/login") return NextResponse.next();

  const adminId = await verifySession(request.cookies.get(SESSION_COOKIE)?.value);
  if (!adminId) return NextResponse.redirect(new URL("/admin/login", request.url));
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*"],
};
