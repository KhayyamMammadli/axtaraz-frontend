import { AXTAR_API_BASE_URL } from "@/features/axtar-api";

/** Header catalog: category tree with active ad counts (own + descendants). Cached here and in api.axtar.az for 5 minutes. */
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

export async function GET() {
  try {
    const response = await fetch(`${AXTAR_API_BASE_URL}categories`, { headers: { Accept: "application/json" }, next: { revalidate: 300 }, signal: AbortSignal.timeout(12000) });
    if (!response.ok) throw new Error("Catalog request failed");
    const payload = await response.json();
    if (payload.success !== true || !Array.isArray(payload.data)) throw new Error("Invalid catalog response");
    return Response.json({ success: true, data: clean(payload.data) }, { headers: { "Cache-Control": "public, max-age=60, s-maxage=300, stale-while-revalidate=300" } });
  } catch {
    return Response.json({ message: "Kateqoriyalar yüklənmədi." }, { status: 502 });
  }
}
