import { NextRequest, NextResponse } from "next/server";
import { getBackendOrigin } from "./lib/server/backendOrigin";

/**
 * Rewrite /uploads/* to the backend with headers.
 * /api/v1/* is handled by app/api/v1/[...path]/route.ts so Authorization
 * is reliably forwarded (middleware rewrite does not send it to the backend).
 */
export function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  if (pathname.startsWith("/uploads/")) {
    const url = new URL(pathname + request.nextUrl.search, getBackendOrigin());
    const requestHeaders = new Headers(request.headers);
    return NextResponse.rewrite(url, { request: { headers: requestHeaders } });
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/uploads/:path*"],
};
