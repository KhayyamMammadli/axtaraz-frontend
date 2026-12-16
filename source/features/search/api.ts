import { orderListingMatches } from "./search-relevance";
import type { AdType } from "@/features/listings/ad-types";
import { searchPublicInventory } from "./public-search";
import { cookies, headers } from "next/headers";
import { sessionCookie } from "@/features/auth/server-session";
import { clientIp } from "@/features/client-ip";
import { toListings } from "@/features/listings/api";
import type { Listing } from "@/features/listings/data";
import type { AudioProductType } from "./audio-product-types";
import type { SellerType } from "./seller-types";
import type { PlateSearchFilter } from "@/features/listings/registration-plates";
import type { MobileNumberQuery } from "@/features/listings/mobile-numbers";

/** The search API is search.axtar.az (Meilisearch + MySQL, logs every search into ClickHouse), not api.axtar.az */
const searchBaseUrl = process.env.SEARCH_BASE_URL?.trim() || "https://search.axtar.az/";
export const SEARCH_API_BASE_URL = searchBaseUrl.endsWith("/") ? searchBaseUrl : `${searchBaseUrl}/`;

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

/**
 * Filters of the search page. Static: category, price, sort. Dynamic (category form fields of the shown ads):
 * attrs = field id → values (any of them), ranges = field id → min / max
 */
export type SearchFilters = {
  adTypes?: AdType[];
  categoryId?: string;
  audioType?: AudioProductType | AudioProductType[];
  sellerType?: SellerType;
  registrationPlate?: PlateSearchFilter;
  mobileNumber?: MobileNumberQuery;
  priceFrom?: string;
  priceTo?: string;
  sortBy?: "newest" | "oldest" | "cheap" | "expensive";
  attrs?: Record<string, string[]>;
  ranges?: Record<string, { min?: string; max?: string }>;
};

export type ProductRequest = { page?: number; signal?: AbortSignal; countOnly?: boolean };

/** One dynamic filter of GET {search}/search/filters */
export type SearchFacet = { id: number; title: string; kind: "options" | "color" | "boolean" | "range"; options?: { value: string; label: string; count: number }[]; min?: number; max?: number };

/** ids: only these ads, in this order (the photo search results, the most similar first) */
export function filterParams(query: string, filters: SearchFilters, withAttrs: boolean, ids?: string[]): URLSearchParams {
  const params = new URLSearchParams();
  if (query) params.set("q", query);
  if (ids) params.set("ids", ids.join(","));
  if (filters.categoryId) params.set("category_id", filters.categoryId);
  if (filters.priceFrom) params.set("price_from", filters.priceFrom);
  if (filters.priceTo) params.set("price_to", filters.priceTo);
  if (!withAttrs) return params;
  if (filters.sortBy) params.set("sort_by", filters.sortBy);
  for (const [field, values] of Object.entries(filters.attrs ?? {})) values.forEach(value => params.append(`attrs[${field}][]`, value));
  for (const [field, range] of Object.entries(filters.ranges ?? {})) {
    if (range.min) params.set(`attrs[${field}][min]`, range.min);
    if (range.max) params.set(`attrs[${field}][max]`, range.max);
  }
  return params;
}

/** GET {search}/search/filters: the dynamic filters of the ads shown for the words and the static filters */
export async function getSearchFacets(query: string, filters: SearchFilters = {}, ids?: string[]): Promise<SearchFacet[]> {
  const response = await fetch(`${SEARCH_API_BASE_URL}search/filters?${filterParams(query, filters, false, ids)}`, {
    headers: { Accept: "application/json" },
    cache: "no-store",
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw new Error("Filterlər yüklənmədi.");
  const payload = await response.json();
  if (payload.success !== true || !Array.isArray(payload.data)) throw new Error("Filter cavabı düzgün deyil.");
  return payload.data.filter((facet: SearchFacet) => Number.isInteger(facet.id) && typeof facet.title === "string");
}

/** GET {search}/search/products: the answer is { data: [...], meta: { total, ... }, success } */
export async function searchProducts(query: string, perPage = 60, filters: SearchFilters = {}, ids?: string[], request: ProductRequest = {}): Promise<{ items: Listing[]; total: number }> {
  if (!ids && query.trim()) {
    const current = await searchPublicInventory(query, filters).catch(() => null);
    if (current) {
      const start = ((request.page ?? 1) - 1) * perPage;
      const items = await toListings(current.slice(start, start + perPage), { categoryId: filters.categoryId, countOnly: request.countOnly });
      return { items, total: current.length };
    }
  }
  const params = filterParams(query, filters, true, ids);
  params.set("per_page", String(perPage));
  if (request.page) params.set("page", String(request.page));
  const response = await fetch(`${SEARCH_API_BASE_URL}search/products?${params}`, {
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
