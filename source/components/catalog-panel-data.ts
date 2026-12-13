import type { CatalogCategory } from "@/features/listings/catalog-tree";

export { categoryHref, type CatalogCategory } from "@/features/listings/catalog-tree";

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
