import type { CatalogCategory } from "@/features/listings/catalog-tree";

export { categoryHref, type CatalogCategory } from "@/features/listings/catalog-tree";

export const catalogIcons: Record<number, string> = {
  1: "🚗", 2: "📺", 3: "🏡", 4: "🛠️", 5: "📱", 6: "👜", 7: "💻", 8: "🪴", 9: "🧺", 10: "🧱", 11: "🦴", 12: "🛒", 13: "⚙️", 14: "🔩",
  15: "👕", 16: "💄", 17: "🎨", 18: "💼", 19: "🏷️", 20: "🔍", 21: "🧸", 22: "🐾", 23: "🏢", 24: "🏥", 25: "💍", 26: "🍽️", 27: "🧃", 28: "⚽",
};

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
