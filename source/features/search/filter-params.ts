import type { AdType } from "@/features/listings/ad-types";
import type { AudioProductType } from "./audio-product-types";
import type { SellerType } from "./seller-types";
import type { PlateSearchFilter } from "@/features/listings/registration-plates";
import type { MobileNumberQuery } from "@/features/listings/mobile-numbers";

// Client-safe part of features/search/api.ts: the browser builds the same search.axtar.az query (browser-search.ts)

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
