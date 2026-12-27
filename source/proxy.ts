import { NextResponse, type NextRequest } from "next/server";
import { STOREFRONT_HEADER } from "@/features/ownerships/business-address";

/**
 * {subdomain}.axtar.az: the own site of a business whose package gives the subdomain.
 * Its home (/ with the profile's query) renders app/site/[subdomain]; every other page of the site
 * (an ad, login, the catalog ...) opens on axtar.az itself. Locally: {subdomain}.localhost:7010.
 */
const BASE_DOMAINS = ["axtar.az", "localhost"];
const SUBDOMAIN = /^[a-z0-9]{5,30}$/;

function storefrontOf(host: string) {
  const name = host.toLowerCase().replace(/:\d+$/, "");
  for (const base of BASE_DOMAINS) {
    if (!name.endsWith("." + base)) continue;
    const label = name.slice(0, -base.length - 1);
    return SUBDOMAIN.test(label) ? { label, base } : null;
  }
  return null;
}

export function proxy(request: NextRequest) {
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? "";
  const storefront = storefrontOf(host.split(",")[0].trim());
  const headers = new Headers(request.headers);
  // Only this proxy says a request is a storefront: a header sent by the visitor is dropped
  headers.delete(STOREFRONT_HEADER);
  const { pathname, search } = request.nextUrl;

  if (!storefront) {
    if (pathname === "/site" || pathname.startsWith("/site/")) {
      return NextResponse.rewrite(new URL("/not-found-page", request.url), { request: { headers } });
    }
    return NextResponse.next({ request: { headers } });
  }

  // Files and the site's own API work on the subdomain too (same server)
  if (pathname.startsWith("/_next/") || pathname.startsWith("/api/") || /\.[a-z0-9]+$/i.test(pathname)) {
    return NextResponse.next({ request: { headers } });
  }

  if (pathname === "/") {
    headers.set(STOREFRONT_HEADER, storefront.label);
    return NextResponse.rewrite(new URL("/site/" + storefront.label + search, request.url), { request: { headers } });
  }

  const protocol = request.headers.get("x-forwarded-proto")?.split(",")[0].trim() || request.nextUrl.protocol.replace(/:$/, "");
  const port = host.match(/:(\d+)$/)?.[1];
  return NextResponse.redirect(`${protocol}://${storefront.base}${port ? ":" + port : ""}${pathname}${search}`);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image).*)"],
};
