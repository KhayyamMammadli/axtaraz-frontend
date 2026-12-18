import { AD_TYPE_VALUES } from "@/features/listings/ad-types";

const editDestination = new RegExp(String.raw`^/ad/create\?type=(?:${AD_TYPE_VALUES.join("|")})&edit=[1-9]\d*$`);
const resumeId = "[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}";
const newListing = new RegExp(String.raw`^/ad/create\?type=(?:${AD_TYPE_VALUES.join("|")})(?:&category=71)?(?:&resume=${resumeId})?$`);
const businessDetails = /^\/ownerships\/create\/details\?package=[a-zA-Z0-9_-]{1,100}&period=[1-9]\d{0,4}$/;
const businessEdit = /^\/ownerships\/[1-9]\d*\/edit$/;
const accountRoute = /^\/account\/(profile|listings|businesses|posts|statistics|costs)$/;
const directoryRoute = /^\/(full-search|ownerships|posts|favorites)$/;

export function loginDestination(next: string | null) {
  const fallback = "/account/listings";
  if (!next || !next.startsWith("/") || /[\\\u0000-\u001f]/.test(next) || next.startsWith("//")) return fallback;
  if (/^\/messages(?:\?(?:meta_id=[1-9]\d*|product_id=[1-9]\d*(?:&product_slug=[^&#]+(?:&ownership_id=[1-9]\d*)?)?|business_id=[1-9]\d*|view=notifications|view=support(?:&ticket=(?:new(?:&product_id=[1-9]\d*|&topic=profile)?|[1-9]\d*))?))?$/.test(next)
    || /^\/ad\/[A-Za-z0-9_%.-]+-[1-9]\d*\?promote=1$/.test(next)
    || editDestination.test(next) || newListing.test(next) || businessDetails.test(next) || businessEdit.test(next)
    || next === "/posts/create" || next === "/ownerships/create" || next === "/ad/create") return next;
  const path = next.split(/[?#]/, 1)[0];
  if (!accountRoute.test(path) && !directoryRoute.test(path)) return fallback;
  const url = new URL(next, "https://axtar.az");
  return url.pathname + url.search;
}

export type AuthPageProps = { searchParams: Promise<{ next?: string | string[] }> };

export function authHref(path: "/login" | "/login?passwordReset=1" | "/register" | "/forgot-password" | "/verify-otp", next?: string | string[] | null) {
  if (!next || typeof next !== "string") return path;
  const params = new URLSearchParams({ next: loginDestination(next) });
  return `${path}${path.includes("?") ? "&" : "?"}${params}`;
}

export function destinationName(path: string) {
  const section = path.split("?")[0];
  if (businessEdit.test(path)) return "Biznesi redaktə et";
  const labels: Record<string, string> = {
    "/account/profile": "Şəxsi məlumatlar", "/account/listings": "Elanlarım", "/account/businesses": "Bizneslərim",
    "/account/posts": "Bloqlarım", "/account/statistics": "Statistika", "/account/costs": "Xərclərim",
    "/messages": path.includes("view=support") ? "Dəstək" : path.includes("view=notifications") ? "Bildirişlər" : "Mesajlar",
    "/favorites": "Seçilmişlər", "/full-search": "Axtarış", "/ownerships": "Bizneslər", "/posts": "Bloqlar",
    "/ad/create": "Elan yerləşdirilməsi", "/posts/create": "Bloq yaz",
    "/ownerships/create": "Biznes yarat", "/ownerships/create/details": "Biznes yarat",
  };
  return path.includes("promote=1") ? "Elanın reklamı" : labels[section];
}
