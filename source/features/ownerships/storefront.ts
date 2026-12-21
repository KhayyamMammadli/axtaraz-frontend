/** Set by proxy.ts when a request is the home of {subdomain}.axtar.az (app/site/[subdomain]) */
export const STOREFRONT_HEADER = "x-axtar-storefront";

/**
 * Where a business opens: its {subdomain}.axtar.az when the package gives it (`url` of the API), otherwise
 * /own/{slug}. /ownerships/{id} is only the old address (it redirects here).
 */
export function businessPublicHref(business: { id: number; slug?: string | null; url?: string | null }) {
  // Without a slug (an api that does not send it yet) `url` is not checked against the package: keep the old address
  if (!business.slug) return "/ownerships/" + business.id;
  if (business.url && /^https?:\/\//.test(business.url)) return business.url;
  return "/own/" + encodeURIComponent(business.slug);
}

/** Address on axtar.az itself (saved in the visitor's favorites, so it must not depend on the package) */
export function businessPath(business: { id: number; slug?: string | null }) {
  return businessPublicHref({ id: business.id, slug: business.slug });
}
