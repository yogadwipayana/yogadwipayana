import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { buildCsp, createNonce, CSP_HEADER, CSP_REPORT_GROUP, CSP_REPORT_PATH } from "@/lib/csp";
import { safeRedirectPath } from "@/lib/safe-redirect";

const PROTECTED_PREFIXES = ["/dashboard"];
const AUTH_ONLY_PREFIXES = ["/sign-in", "/sign-up", "/forgot-password"];

/**
 * Pages get a per-request CSP nonce. API routes and router prefetches skip it,
 * as the Next.js CSP guide recommends: they render no document.
 */
function wantsCsp(request: NextRequest): boolean {
  return (
    !request.nextUrl.pathname.startsWith("/api/") &&
    !request.headers.has("next-router-prefetch") &&
    request.headers.get("purpose") !== "prefetch"
  );
}

export async function proxy(request: NextRequest) {
  const nonce = wantsCsp(request) ? createNonce() : null;
  const csp = nonce
    ? buildCsp(nonce, { dev: process.env.NODE_ENV === "development" })
    : null;

  // Next.js reads the nonce from the CSP *request* header and stamps it on
  // its own scripts; the layout reads `x-nonce` for third-party ones. Built
  // fresh each time so cookies refreshed by Supabase below are forwarded too.
  const forward = () => {
    if (!nonce || !csp) return NextResponse.next({ request });
    const headers = new Headers(request.headers);
    headers.set(CSP_HEADER, csp);
    headers.set("x-nonce", nonce);
    return NextResponse.next({ request: { headers } });
  };

  let response = forward();

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          response = forward();
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  // IMPORTANT: do not run code between createServerClient and getUser —
  // it's how supabase-ssr refreshes the session cookie.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;
  const isProtected = PROTECTED_PREFIXES.some((p) => pathname.startsWith(p));
  const isAuthOnly = AUTH_ONLY_PREFIXES.some((p) => pathname.startsWith(p));

  if (!user && isProtected) {
    const url = request.nextUrl.clone();
    url.pathname = "/sign-in";
    url.searchParams.set("next", safeRedirectPath(pathname));
    return NextResponse.redirect(url);
  }

  if (user && isAuthOnly) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    url.search = "";
    return NextResponse.redirect(url);
  }

  if (csp) {
    response.headers.set(CSP_HEADER, csp);
    response.headers.set("Reporting-Endpoints", `${CSP_REPORT_GROUP}="${CSP_REPORT_PATH}"`);
  }
  return response;
}

export const config = {
  // Skip static assets, images, and Next.js internals.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|gif|webp|avif|ico)$).*)"],
};
