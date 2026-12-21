import { orderListingMatches } from "./search-relevance";
import { cookies, headers } from "next/headers";
import { sessionCookie } from "@/features/auth/server-session";
import { AXTAR_API_BASE_URL } from "@/features/axtar-api";
import { clientIp } from "@/features/client-ip";
import { toListings } from "@/features/listings/api";
import type { Listing } from "@/features/listings/data";
import { filterParams, type ProductRequest, type SearchFacet, type SearchFilters } from "./filter-params";

export { filterParams, type ProductRequest, type SearchFacet, type SearchFilters };

// Ads and filters always come from api.axtar.az; search.axtar.az only gives the hints of the search input (browser-search.ts)

/** Headers of a search call: where it comes from (search logs), who searched (optional token) and the visitor's ip / browser */
export async function searchHeaders(source: "site-web" | "site-suggest" | "site-filter-preview"): Promise<Record<string, string>> {
  const result: Record<string, string> = { Accept: "application/json", "X-Search-Source": source };
  const token = (await cookies()).get(sessionCookie)?.value;
  if (token) result.Authorization = `Bearer ${token}`;
  const incoming = await headers();
  const ip = clientIp(incoming);
  if (ip) result["X-Forwarded-For"] = ip;
  const userAgent = incoming.get("user-agent");
  if (userAgent) result["User-Agent"] = userAgent.slice(0, 400);
  const referer = incoming.get("referer");
  if (referer) result.Referer = referer.slice(0, 500);
  return result;
}

/** GET {api}/listings/filters: the dynamic filters of the ads shown for the words and the static filters */
export async function getSearchFacets(query: string, filters: SearchFilters = {}, ids?: string[]): Promise<SearchFacet[]> {
  const response = await fetch(`${AXTAR_API_BASE_URL}listings/filters?${filterParams(query, filters, false, ids)}`, {
    headers: { Accept: "application/json" },
    cache: "no-store",
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw new Error("Filterlər yüklənmədi.");
  const payload = await response.json();
  if (payload.success !== true || !Array.isArray(payload.data)) throw new Error("Filter cavabı düzgün deyil.");
  return payload.data.filter((facet: SearchFacet) => Number.isInteger(facet.id) && typeof facet.title === "string");
}

/** GET {api}/listings/products with typed words or ids: the answer is { data: [...], meta: { total, ... }, success } */
export async function searchProducts(query: string, perPage = 60, filters: SearchFilters = {}, ids?: string[], request: ProductRequest = {}): Promise<{ items: Listing[]; total: number }> {
  // The words are searched by api.axtar.az (meilisearch), which also logs the search
  const params = filterParams(query, filters, true, ids);
  params.set("per_page", String(perPage));
  if (request.page) params.set("page", String(request.page));
  const response = await fetch(`${AXTAR_API_BASE_URL}listings/products?${params}`, {
    headers: await searchHeaders(request.countOnly ? "site-filter-preview" : "site-web"),
    cache: "no-store",
    signal: request.signal ? AbortSignal.any([request.signal, AbortSignal.timeout(12000)]) : AbortSignal.timeout(12000),
  });
  if (!response.ok) throw new Error("Axtarış nəticələri yüklənmədi.");
  const payload = await response.json();
  if (payload.success === false || !Array.isArray(payload.data)) throw new Error("Axtarış cavabı düzgün deyil.");
  const items = await toListings(payload.data.filter((product: { status?: string }) => !product.status || product.status === "active"), { categoryId: filters.categoryId, countOnly: request.countOnly });
  // Keep remote-only matches (e.g. indexed synonyms) and the server's total.
  const ordered = query && !ids && !filters.sortBy && !request.countOnly ? orderListingMatches(items, query) : items;
  return { items: ordered, total: Number.isInteger(payload.meta?.total) ? payload.meta.total : items.length };
}
