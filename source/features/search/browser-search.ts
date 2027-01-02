"use client";

import type { AdType } from "@/features/listings/ad-types";
import { publicEndpoints } from "@/features/public-endpoints";
import { filterParams, type SearchFacet, type SearchFilters } from "./filter-params";

/**
 * The browser calls the services itself (visible XHR in the network tab): ads and filters come from api.axtar.az,
 * search.axtar.az only gives the hints of the search input ("did you mean"). Plain GET without custom headers: no CORS preflight. `source` names the caller for the search logs.
 */
async function searchGet<T>(service: "api" | "search", path: string, params: URLSearchParams, source: string, signal?: AbortSignal): Promise<T> {
  params.set("source", source);
  const response = await fetch(`${publicEndpoints()[service]}${path}?${params}`, {
    headers: { Accept: "application/json" }, cache: "no-store", signal,
  });
  if (!response.ok) throw new Error(`search ${response.status}`);
  return response.json();
}

type Suggestion = { id: number; title: string; highlight: string };
export type Suggestions = {
  items: { id: number; slug?: string; title: string; highlight: string; price: number | string | null; image: string; category: string; adType?: AdType }[];
  references: Suggestion[];
  categories: Suggestion[];
};

/** GET {search}/search/suggestions?q= => reference words, categories and which ads match; the ads themselves come from api.axtar.az */
export async function fetchSuggestions(query: string, signal?: AbortSignal): Promise<Suggestions> {
  // answer: { data: { data: [ads + highlight_title], reference_data: [{ id, title, highlight_title }], categories: [...] } }
  const payload = await searchGet<{ data?: Record<string, unknown> }>("search", "search/suggestions",
    new URLSearchParams({ q: query.trim().slice(0, 100) }), "site-suggest", signal);
  const body = payload?.data;
  if (!body || !Array.isArray(body.data)) throw new Error("Axtarış təklifləri yüklənmədi.");
  const list = (value: unknown) => (Array.isArray(value) ? (value as Record<string, unknown>[]) : []);
  const hits = new Map(list(body.data).slice(0, 5).map(item => [Number(item.id), item.highlight_title]));
  const items = (await fetchSuggestedAds([...hits.keys()], signal)).map(item => ({
    id: Number(item.id),
    slug: typeof item.id_slug === "string" ? item.id_slug : undefined,
    title: String(item.title ?? ""),
    highlight: String(hits.get(Number(item.id)) ?? item.title ?? ""),
    price: typeof item.price === "number" || typeof item.price === "string" ? item.price : null,
    image: typeof item.image === "string" ? item.image : "",
    category: (item.category as { title?: string } | null)?.title ?? "",
    adType: (["offer", "wanted", "lost"] as const).find(type => type === item.ad_type),
  }));
  const words = (value: unknown, limit: number) => list(value)
    .map(item => ({ id: Number(item.id), title: String(item.title ?? "").trim(), highlight: String(item.highlight_title ?? item.title ?? "") }))
    .filter((item, index, all) => item.title && all.findIndex(other => other.title.toLocaleLowerCase("az") === item.title.toLocaleLowerCase("az")) === index)
    .slice(0, limit);
  return { items, references: words(body.reference_data, 6), categories: words(body.categories, 5) };
}

/** GET {api}/listings/products?ids=: fetch the suggested ads in order and surface a failed request */
async function fetchSuggestedAds(ids: number[], signal?: AbortSignal): Promise<Record<string, unknown>[]> {
  if (!ids.length) return [];
  const params = new URLSearchParams({ ids: ids.join(","), per_page: String(ids.length) });
  const payload = await searchGet<{ data?: unknown }>("api", "listings/products", params, "site-suggest", signal);
  if (!Array.isArray(payload.data)) throw new Error("Elanlar yüklənmədi.");
  return payload.data;
}

export type SearchRow = Record<string, unknown> & { id: number; id_slug: string; title: string; status?: string };
export type SearchPage = { rows: SearchRow[]; total: number; lastPage: number };

/** GET {api}/listings/products: one page of ads for the typed words and filters */
export async function fetchSearchPage(query: string, filters: SearchFilters, page: number, perPage: number, signal?: AbortSignal): Promise<SearchPage> {
  const params = filterParams(query, filters, true);
  params.set("per_page", String(perPage));
  params.set("page", String(page));
  if (filters.adTypes?.length === 1) params.set("ad_type", filters.adTypes[0]);
  const payload = await searchGet<{ success?: boolean; data?: unknown; meta?: { total?: number; last_page?: number } }>(
    "api", "listings/products", params, "site-web", signal);
  if (payload.success === false || !Array.isArray(payload.data)) throw new Error("bad search answer");
  const rows = (payload.data as SearchRow[]).filter(row => !row.status || row.status === "active");
  const total = Number.isSafeInteger(payload.meta?.total) ? Number(payload.meta?.total) : rows.length;
  const lastPage = Number.isSafeInteger(payload.meta?.last_page) ? Number(payload.meta?.last_page) : page;
  return { rows, total, lastPage };
}

/** GET {api}/listings/filters: the dynamic filters of the ads shown for the words */
export async function fetchSearchFacets(query: string, filters: SearchFilters, signal?: AbortSignal): Promise<SearchFacet[]> {
  const params = filterParams(query, filters, false);
  if (filters.adTypes?.length === 1) params.set("ad_type", filters.adTypes[0]);
  const payload = await searchGet<{ success?: boolean; data?: unknown }>("api", "listings/filters", params, "site-web", signal);
  if (payload.success !== true || !Array.isArray(payload.data)) throw new Error("bad filters answer");
  return (payload.data as SearchFacet[]).filter(facet => Number.isInteger(facet.id) && typeof facet.title === "string");
}
