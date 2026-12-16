import { AXTAR_API_BASE_URL } from "@/features/axtar-api";
import { cache } from "react";
import { normalizeCatalogTitle } from "./catalog-title";
import { findCategoryPath, type CatalogCategory } from "./catalog-tree";
import { readListingCache } from "@/features/listing-cache";

/** Header catalog: category tree with active ad counts (own + descendants), from the Redis cache of the site lists (key `catalog`). */
type ApiCategory = { id: number; title: string; products_count?: number; product_total_count?: number; children?: ApiCategory[] };

const toCount = (value: unknown) => { const count = Number(value); return Number.isInteger(count) && count > 0 ? count : 0; };

function clean(items: ApiCategory[]): CatalogCategory[] {
  return items.map(item => {
    if (!item || !Number.isInteger(item.id) || item.id < 1 || typeof item.title !== "string" || (item.children !== undefined && !Array.isArray(item.children))) throw new Error("Invalid category");
    const children = clean(item.children || []);
    // own ads + descendants'; summed here when a node has no total (older cached API response)
    const count = item.product_total_count !== undefined ? toCount(item.product_total_count) : toCount(item.products_count) + children.reduce((sum, child) => sum + child.count, 0);

    const title = normalizeCatalogTitle(item.title);
    return { id: item.id, title, count, children };
  });
}

async function categories(): Promise<ApiCategory[]> {
  const cached = await readListingCache<ApiCategory[]>("catalog");
  if (Array.isArray(cached)) return cached;
  // Missing key: api.axtar.az builds the tree and caches it again
  const response = await fetch(`${AXTAR_API_BASE_URL}listings/catalog`, { headers: { Accept: "application/json" }, cache: "no-store", signal: AbortSignal.timeout(12000) });
  if (!response.ok) throw new Error("Catalog request failed");
  const payload = await response.json();
  if (payload.success !== true || !Array.isArray(payload.data)) throw new Error("Invalid catalog response");
  return payload.data;
}

// Keep one tree lookup per render; Redis owns cross-request invalidation.
export const getListingCatalog = cache(async () => {
  const tree = clean(await categories());
  if (process.env.NODE_ENV !== "development") return tree;
  const { frontendInventory } = await import("@/features/search/frontend-inventory");
  const addSamples = (item: CatalogCategory) => ({ ...item, count: item.count + frontendInventory(String(item.id)).length });
  return tree.map(root => ({ ...addSamples(root), children: root.children.map(addSamples) }));
});

export async function getListingCategoryPath(id: string | undefined) {
  if (!id) return [];
  try {
    return findCategoryPath(await getListingCatalog(), id);
  } catch {
    return [];
  }
}
