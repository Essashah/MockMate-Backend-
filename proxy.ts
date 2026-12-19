import { NextResponse, type NextRequest } from "next/server";

import { updateSession } from "@/lib/supabase/proxy";

const HOME_PATH = "/subjects";
const AUTH_PAGES = ["/login", "/signup"];
const PUBLIC_PREFIXES = [...AUTH_PAGES, "/auth"];

function matchesPrefix(pathname: string, prefixes: readonly string[]) {
  return prefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

// A redirect is a new response, so refreshed auth cookies must be copied onto it.
function redirectWithCookies(url: URL, from: NextResponse) {
  const redirect = NextResponse.redirect(url);
  for (const cookie of from.cookies.getAll()) {
    redirect.cookies.set(cookie);
  }
  return redirect;
}

// Optimistic check only: "is there a valid login?". Role checks and data access are enforced
// on the server (lib/auth.ts) and by row-level security.
export async function proxy(request: NextRequest) {
  const { response, userId } = await updateSession(request);
  const { pathname, search } = request.nextUrl;

  if (!userId && pathname !== "/" && !matchesPrefix(pathname, PUBLIC_PREFIXES)) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", `${pathname}${search}`);
    return redirectWithCookies(loginUrl, response);
  }

  if (userId && matchesPrefix(pathname, AUTH_PAGES)) {
    return redirectWithCookies(new URL(HOME_PATH, request.url), response);
  }

  return response;
}

export const config = {
  // Skip static assets so the proxy doesn't run (and call Supabase) for every image and font.
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
