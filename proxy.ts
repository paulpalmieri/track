import { NextResponse, type NextRequest } from "next/server";
import { isValidSession, SESSION_COOKIE } from "@/lib/auth";

// Gate every page behind the session cookie. /api/v1 uses bearer tokens (checked in the handlers).
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (await isValidSession(request.cookies.get(SESSION_COOKIE)?.value)) {
    return NextResponse.next();
  }
  const url = request.nextUrl.clone();
  url.pathname = "/login";
  url.search = pathname === "/" ? "" : `?next=${encodeURIComponent(pathname + search)}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!login|api/|_next/static|_next/image|favicon.ico|icon|apple-icon|manifest).*)"],
};
