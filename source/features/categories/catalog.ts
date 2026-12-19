import { AXTAR_API_BASE_URL } from "@/features/axtar-api";

/** Category tree of GET {api}/listings/catalog (Redis-cached in api.axtar.az, flushed on every category / ad change) */
// attachment: url of the category image on storage.axtar.az (panel: categories.attachment)
export type ApiCategory = { id: number; title: string; slug?: string | null; attachment?: string | null; products_count?: number; product_total_count?: number; children?: ApiCategory[] };
export type CategoryNode = { id: number; title: string; slug: string | null; parentId: number | null };

export async function fetchCatalog(): Promise<ApiCategory[]> {
  const response = await fetch(`${AXTAR_API_BASE_URL}listings/catalog`, { headers: { Accept: "application/json" }, cache: "no-store", signal: AbortSignal.timeout(12000) });
  if (!response.ok) throw new Error("Catalog request failed");
  const payload = await response.json();
  if (payload.success !== true || !Array.isArray(payload.data)) throw new Error("Invalid catalog response");
  return payload.data;
}

function flatten(items: ApiCategory[], parentId: number | null = null, into: CategoryNode[] = []): CategoryNode[] {
  for (const item of items) {
    if (!item || !Number.isInteger(item.id)) continue;
    into.push({ id: item.id, title: String(item.title ?? ""), slug: typeof item.slug === "string" && item.slug ? item.slug : null, parentId });
    if (Array.isArray(item.children)) flatten(item.children, item.id, into);
  }
  return into;
}

/** Every category of the tree (server side only: it asks the API) */
export async function catalogNodes(): Promise<CategoryNode[]> {
  return flatten(await fetchCatalog());
}
