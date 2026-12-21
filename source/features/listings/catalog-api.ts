import { cache } from "react";
import { normalizeCatalogTitle } from "./catalog-title";
import { findCategoryPath, flattenCategories, type CatalogCategory } from "./catalog-tree";
import { fetchCatalog, type ApiCategory } from "@/features/categories/catalog";

/** Header catalog: category tree with active ad counts (own + descendants), GET {api}/listings/catalog (Redis-cached there). */

const toCount = (value: unknown) => { const count = Number(value); return Number.isInteger(count) && count > 0 ? count : 0; };
// Only an absolute http(s) address of the storage server is an image (an older API answer gave site paths)
const toImage = (value: unknown) => typeof value === "string" && /^https?:\/\//.test(value) ? value : null;

function clean(items: ApiCategory[]): CatalogCategory[] {
  return items.map(item => {
    if (!item || !Number.isInteger(item.id) || item.id < 1 || typeof item.title !== "string" || (item.children !== undefined && !Array.isArray(item.children))) throw new Error("Invalid category");
    const children = clean(item.children || []);
    // own ads + descendants'; summed here when a node has no total (older cached API response)
    const count = item.product_total_count !== undefined ? toCount(item.product_total_count) : toCount(item.products_count) + children.reduce((sum, child) => sum + child.count, 0);

    const title = normalizeCatalogTitle(item.title);
    return { id: item.id, title, slug: typeof item.slug === "string" && item.slug ? item.slug : null, image: toImage(item.attachment), count, children };
  });
}

// Keep one tree lookup per render; api.axtar.az owns the cache (flushed on every change of a category or an ad).
export const getListingCatalog = cache(async () => {
  const tree = clean(await fetchCatalog());
  const { frontendInventory } = await import("@/features/search/frontend-inventory");
  const counts = new Map<number, number>();
  for (const row of await frontendInventory()) {
    for (const id of new Set([Number(row.categoryId), Number(row.parentId)])) {
      counts.set(id, (counts.get(id) ?? 0) + 1);
    }
  }
  function addLocalCounts(item: CatalogCategory): CatalogCategory {
    return { ...item, count: item.count + (counts.get(item.id) ?? 0), children: item.children.map(addLocalCounts) };
  }
  return tree.map(addLocalCounts);
});

export async function getListingCategoryPath(id: string | undefined) {
  if (!id) return [];
  try {
    return findCategoryPath(await getListingCatalog(), id);
  } catch {
    return [];
  }
}

/** The category of /category/{slug} (the panel keeps slugs unique), undefined when there is none */
export async function findCategoryBySlug(slug: string) {
  return flattenCategories(await getListingCatalog()).find(item => item.slug === slug);
}

/**
 * A category without typed words / photo lives at /category/{slug}: /full-search?category={id} (every category link
 * and the filter bar) goes there with its other params. null: the page stays on /full-search.
 */
export async function categoryPageHref(params: Record<string, string | string[] | undefined>): Promise<string | null> {
  const category = [params.category ?? []].flat()[0];
  const title = [params.title ?? []].flat()[0];
  if (!category || !/^\d+$/.test(category) || title?.trim() || params.photo) return null;
  try {
    const slug = flattenCategories(await getListingCatalog()).find(item => item.id === Number(category))?.slug;
    if (!slug) return null;
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (key !== "category" && value !== undefined) [value].flat().forEach(item => query.append(key, item));
    }
    const tail = query.toString();
    return `/category/${encodeURIComponent(slug)}${tail ? `?${tail}` : ""}`;
  } catch {
    return null;
  }
}
