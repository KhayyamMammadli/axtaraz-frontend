export type CatalogCategory = { id: number; title: string; count: number; children: CatalogCategory[] };
export const REAL_ESTATE_CATEGORY = 3;

export const categoryHref = (id: number) => `/full-search?category=${id}`;

export function findCategoryPath(categories: CatalogCategory[], id: string): CatalogCategory[] {
  for (const category of categories) {
    if (String(category.id) === id) return [category];
    const path = findCategoryPath(category.children, id);
    if (path.length) return [category, ...path];
  }
  return [];
}
