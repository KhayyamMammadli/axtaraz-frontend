import type { Listing } from "@/features/listings/data";
import type { FavoriteIds } from "@/features/favorites/types";

export type ViewedCategory = { product: number; category: string; at: number };
export type FeedInterests = {
  favorites: Pick<FavoriteIds, "ownerships" | "products">;
  views: ViewedCategory[];
  now: number;
};

const day = 86_400_000;
const maxViews = 20;
const freshFor = 14 * day;

function historyKey(customerId?: number) {
  return "axtar.feed.categories.v1." + (customerId ?? "guest");
}

// Only the current tab keeps this short history. Never store titles or search text.
export function readViewedCategories(now: number, customerId?: number): ViewedCategory[] {
  try {
    const value: unknown = JSON.parse(sessionStorage.getItem(historyKey(customerId)) ?? "[]");
    if (!Array.isArray(value)) return [];
    return value.filter(row => row && Number.isSafeInteger(row.product) && row.product > 0 &&
      typeof row.category === "string" && /^[1-9]\d*$/.test(row.category) &&
      Number.isFinite(row.at) && row.at <= now && now - row.at < 30 * day).slice(0, maxViews);
  } catch { return []; }
}

export function rememberCategory(product: number, category: string | undefined, customerId?: number) {
  if (!category || !/^[1-9]\d*$/.test(category) || !Number.isSafeInteger(product) || product <= 0) return;
  const at = Date.now();
  const previous = readViewedCategories(at, customerId).filter(row => row.product !== product);
  try {
    sessionStorage.setItem(historyKey(customerId), JSON.stringify([{ product, category, at }, ...previous].slice(0, maxViews)));
  } catch { /* Recommendations also work from follows alone when storage is disabled. */ }
}

// Use the first batches only so loading more results cannot move a later ad above the reader.
export function followedRecommendations(pool: Listing[], { favorites, views, now }: FeedInterests) {
  const followed = new Set(favorites.ownerships);
  if (!followed.size) return [];
  const seen = new Set(views.map(view => view.product));
  const saved = new Set(favorites.products);
  const interests = new Map<string, number>();
  function add(category: string, points: number) {
    interests.set(category, (interests.get(category) ?? 0) + points);
  }
  views.forEach(({ category }, i) => add(category, i < 5 ? 2 : 1));
  for (const item of pool) {
    if (item.categoryId && saved.has(Number(item.id))) add(item.categoryId, 3);
  }

  const candidates = new Map<number, { item: Listing; score: number; published: number }>();
  for (const item of pool) {
    const business = item.business?.id;
    if (!business || !followed.has(business) || item.inactive || seen.has(Number(item.id)) || saved.has(Number(item.id))) continue;
    const published = Date.parse(item.publishedAt ?? "");
    if (!Number.isFinite(published) || published > now || now - published > freshFor) continue;
    const score = interests.get(item.categoryId ?? "") ?? 0;
    if (interests.size && !score) continue;
    const other = candidates.get(business);
    if (!other || score > other.score || (score === other.score && published > other.published)) {
      candidates.set(business, { item, score, published });
    }
  }
  return [...candidates.values()].sort((a, b) => b.score - a.score || b.published - a.published)
    .slice(0, 3).map(entry => entry.item);
}
