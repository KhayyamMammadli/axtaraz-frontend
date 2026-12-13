import { AXTAR_API_BASE_URL } from "@/features/axtar-api";
import { readListingCache } from "@/features/listing-cache";

/** Header catalog: category tree with active ad counts (own + descendants), from the Redis cache of the site lists (key `catalog`). */
type ApiCategory = { id: number; title: string; products_count?: number; product_total_count?: number; children?: ApiCategory[] };
export type CatalogCategory = { id: number; title: string; count: number; children: CatalogCategory[] };

const toCount = (value: unknown) => { const count = Number(value); return Number.isInteger(count) && count > 0 ? count : 0; };

function clean(items: ApiCategory[]): CatalogCategory[] {
  return items.map(item => {
    if (!item || !Number.isInteger(item.id) || item.id < 1 || typeof item.title !== "string" || (item.children !== undefined && !Array.isArray(item.children))) throw new Error("Invalid category");
    const children = clean(item.children || []);
    // own ads + descendants'; summed here when a node has no total (older cached API response)
    const count = item.product_total_count !== undefined ? toCount(item.product_total_count) : toCount(item.products_count) + children.reduce((sum, child) => sum + child.count, 0);
    return { id: item.id, title: item.title, count, children };
  });
}

// Read on every request from the Redis cache (flushed on every change of a category or an ad): never prerendered
export const dynamic = "force-dynamic";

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

export async function GET() {
  try {
    // no-cache: the browser asks again on every page load, a flushed tree is never kept anywhere but in Redis
    return Response.json({ success: true, data: clean(await categories()) }, { headers: { "Cache-Control": "no-cache" } });
  } catch {
    return Response.json({ message: "Kateqoriyalar yüklənmədi." }, { status: 502 });
  }
}
