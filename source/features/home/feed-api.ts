import { AXTAR_API_BASE_URL } from "@/features/axtar-api";
import { readListingCache } from "@/features/listing-cache";
import { toListings } from "@/features/listings/api";
import type { Listing } from "@/features/listings/data";

export const FEED_TABS = ["premium", "vip", "urgent", "sale", "recommended", "latest"] as const;
export type FeedTab = (typeof FEED_TABS)[number];
export const FEED_PAGE_SIZE = 25;
export type HomeFeed = { items: Listing[]; total: number; page: number; lastPage: number };

export function isFeedTab(value: unknown): value is FeedTab {
  return typeof value === "string" && (FEED_TABS as readonly string[]).includes(value);
}

/**
 * GET {api}/listings/feed: the tabs of the home page (levels, price drops, recommended by viewed categories, latest).
 * api.axtar.az, not search.axtar.az: the home page has no typed words. Cached in Redis there, flushed on every change of an ad.
 */
export async function getHomeFeed(tab: FeedTab, page = 1, visitor?: string): Promise<HomeFeed> {
  // The tabs that are the same for every visitor are read from the Redis cache first (recommended depends on the visitor)
  if (tab !== "recommended") {
    const cached = await readListingCache<FeedPayload>(`feed:${tab}:${FEED_PAGE_SIZE}:${page}`);
    if (cached) return toHomeFeed(cached, page);
  }
  const params = new URLSearchParams({ tab, page: String(page), per_page: String(FEED_PAGE_SIZE) });
  if (visitor) params.set("visitor", visitor);
  const response = await fetch(`${AXTAR_API_BASE_URL}listings/feed?${params}`, {
    headers: { Accept: "application/json" },
    cache: "no-store",
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw new Error("Elanlar yüklənmədi.");
  const payload = await response.json();
  if (payload.success !== true) throw new Error("Elan cavabı düzgün deyil.");
  return toHomeFeed(payload, page);
}

/** { data: [ads], meta: { total, current_page, last_page } } of api.axtar.az: an answer or a cached page */
export type FeedPayload = { data?: unknown; meta?: { total?: unknown; current_page?: number; last_page?: number } };

export async function toHomeFeed(payload: FeedPayload, page = 1): Promise<HomeFeed> {
  const meta = payload.meta;
  if (!Array.isArray(payload.data) || !meta || !Number.isInteger(meta.total)) throw new Error("Elan cavabı düzgün deyil.");
  return { items: await toListings(payload.data), total: meta.total as number, page: meta.current_page ?? page, lastPage: meta.last_page ?? page };
}

/** Remembers that the visitor viewed an ad: only the category of it is kept (Redis of api.axtar.az, newest 20 categories) */
export async function recordFeedView(visitor: string, productId: number): Promise<void> {
  await fetch(`${AXTAR_API_BASE_URL}listings/feed/view`, {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify({ visitor, product_id: productId }),
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  });
}
