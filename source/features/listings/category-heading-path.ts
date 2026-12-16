import { findCategoryPath, type CatalogCategory } from "./catalog-tree";

// Keep a single bounded snapshot of public navigation labels for transient
// failures. Never serve stale counts or use this fallback to filter results.
export function categoryHeadingPath(load: () => Promise<CatalogCategory[]>, now = Date.now) {
  let last: { tree: CatalogCategory[]; expires: number } | undefined;
  return async (id?: string): Promise<CatalogCategory[]> => {
    if (!id) return [];
    try {
      const tree = await load();
      last = { tree, expires: now() + 5 * 60_000 };
      return findCategoryPath(tree, id);
    } catch {
      if (!last || now() >= last.expires) return [];
      return findCategoryPath(last.tree, id).map(({ id, title }) => ({ id, title, count: 0, children: [] }));
    }
  };
}
