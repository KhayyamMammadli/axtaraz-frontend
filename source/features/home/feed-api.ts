import { toListing } from "@/features/listings/api";
import type { Listing } from "@/features/listings/data";
import { SEARCH_API_BASE_URL, searchHeaders } from "@/features/search/api";

export const FEED_TABS = ["premium", "vip", "urgent", "sale", "recommended", "latest"] as const;
export type FeedTab = (typeof FEED_TABS)[number];
export const FEED_PAGE_SIZE = 25;
export type HomeFeed = { items: Listing[]; total: number; page: number; lastPage: number };

export function isFeedTab(value: unknown): value is FeedTab {
  return typeof value === "string" && (FEED_TABS as readonly string[]).includes(value);
}

/** GET {search}/search/feed: the tabs of the home page (levels, price drops, recommended by viewed categories, latest) */
export async function getHomeFeed(tab: FeedTab, page = 1, visitor?: string): Promise<HomeFeed> {
  const params = new URLSearchParams({ tab, page: String(page), per_page: String(FEED_PAGE_SIZE) });
  if (visitor) params.set("visitor", visitor);
  const response = await fetch(`${SEARCH_API_BASE_URL}search/feed?${params}`, {
    headers: await searchHeaders("site-web"),
    cache: "no-store",
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw new Error("Elanlar yüklənmədi.");
  const payload = await response.json();
  if (payload.success !== true || !Array.isArray(payload.data) || !Number.isInteger(payload.meta?.total)) throw new Error("Elan cavabı düzgün deyil.");
  return { items: payload.data.map(toListing), total: payload.meta.total, page: payload.meta.current_page ?? page, lastPage: payload.meta.last_page ?? page };
}

/** Remembers that the visitor viewed an ad: only the category of it is kept (Redis, newest 20 categories) */
export async function recordFeedView(visitor: string, productId: number): Promise<void> {
  await fetch(`${SEARCH_API_BASE_URL}search/feed/view`, {
    method: "POST",
    headers: { ...(await searchHeaders("site-web")), "Content-Type": "application/json" },
    body: JSON.stringify({ visitor, product_id: productId }),
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  });
}
