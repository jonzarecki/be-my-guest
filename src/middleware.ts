import { NextResponse, type NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  if (request.cookies.get("BMG_LOCALE")) {
    return NextResponse.next();
  }
  const { pathname } = request.nextUrl;
  if (/nyc/i.test(pathname)) {
    const response = NextResponse.next();
    response.cookies.set("BMG_LOCALE", "en", { path: "/", sameSite: "lax" });
    return response;
  }
  if (/\/g\/|\/host\/|\/rate\//.test(pathname)) {
    const response = NextResponse.next();
    response.cookies.set("BMG_LOCALE", "he", { path: "/", sameSite: "lax" });
    return response;
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/g/:path*", "/host/:path*", "/rate/:path*"],
};
