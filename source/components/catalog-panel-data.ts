export type CatalogCategory = { id: number; title: string; count: number; children: CatalogCategory[] };
export const catalogIcons: Record<number, string> = {
  1: "🚗", 2: "📺", 3: "🏡", 4: "🛠️", 5: "📱", 6: "👜", 7: "💻", 8: "🪴", 9: "🧺", 10: "🧱", 11: "🦴", 12: "🛒", 13: "⚙️", 14: "🔩",
  15: "👕", 16: "💄", 17: "🎨", 18: "💼", 19: "🏷️", 20: "🔍", 21: "🧸", 22: "🐾", 23: "🏢", 24: "🏥", 25: "💍", 26: "🍽️", 27: "🧃", 28: "⚽",
};

export const categoryHref = (id: number) => `/full-search?category=${id}`;

/** Share the in-flight request and loaded tree between the search header and catalog. */
let catalogRequest: Promise<CatalogCategory[]> | null = null;
export function loadCatalog(): Promise<CatalogCategory[]> {
  catalogRequest ??= fetch("/api/catalog").then(async response => {
    const payload = await response.json();
    if (!response.ok || !Array.isArray(payload.data)) throw new Error("Catalog failed");
    return payload.data as CatalogCategory[];
  }).catch(error => { catalogRequest = null; throw error; });
  return catalogRequest;
}

export function findCategoryTitle(categories: CatalogCategory[], id: string): string | undefined {
  for (const category of categories) {
    if (String(category.id) === id) return category.title;
    const title = findCategoryTitle(category.children, id);
    if (title) return title;
  }
}
