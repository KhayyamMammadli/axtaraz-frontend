import { AXTAR_API_BASE_URL } from "@/features/axtar-api";
import { filterParams, type ProductRequest, type SearchFilters } from "@/features/search/api";
import { toListings } from "./api";
import type { Listing } from "./data";

/**
 * GET {api}/listings/products: ads of /full-search WITHOUT typed words (category pages, filters only).
 * api.axtar.az takes the same filters as search.axtar.az /search/products; a typed search (title=) still goes to search.axtar.az.
 */
export async function listProducts(perPage = 60, filters: SearchFilters = {}, request: ProductRequest = {}): Promise<{ items: Listing[]; total: number; lastPage: number }> {
  const params = filterParams("", filters, true);
  params.set("per_page", String(perPage));
  if (request.page) params.set("page", String(request.page));
  const response = await fetch(`${AXTAR_API_BASE_URL}listings/products?${params}`, {
    headers: { Accept: "application/json" },
    cache: "no-store",
    signal: request.signal ? AbortSignal.any([request.signal, AbortSignal.timeout(12000)]) : AbortSignal.timeout(12000),
  });
  if (!response.ok) throw new Error("Elanlar yüklənmədi.");
  const payload = await response.json();
  if (payload.success !== true || !Array.isArray(payload.data)) throw new Error("Elan cavabı düzgün deyil.");
  const items = await toListings(payload.data.filter((product: { status?: string }) => !product.status || product.status === "active"), { categoryId: filters.categoryId, countOnly: request.countOnly });
  return {
    items,
    total: Number.isInteger(payload.meta?.total) ? payload.meta.total : items.length,
    lastPage: Number.isInteger(payload.meta?.last_page) ? payload.meta.last_page : 1,
  };
}
