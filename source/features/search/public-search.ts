import { AXTAR_API_BASE_URL } from "@/features/axtar-api";
import type { ListingProduct } from "@/features/listings/api";
import { getListingCatalog } from "@/features/listings/catalog-api";
import type { SearchFilters } from "./api";
import { searchScore } from "./search-relevance";

type Product = ListingProduct & { category?: { id: number; title: string } };
type Page = { success: boolean; data: Product[]; meta: { total: number; last_page: number } };
const pageSize = 60;

// Never cache cookies or private user results. Only a complete small public feed is authoritative.
async function readPage(page: number) {
  const response = await fetch(`${AXTAR_API_BASE_URL}listings/products?per_page=${pageSize}&page=${page}`, {
    headers: { Accept: "application/json" }, next: { revalidate: 30 }, signal: AbortSignal.timeout(3500),
  });
  if (!response.ok) throw new Error("Elan siyahısı yüklənmədi");
  const payload: Page = await response.json();
  if (!payload.success || !Array.isArray(payload.data) || !Number.isSafeInteger(payload.meta?.total)) throw new Error("Elan siyahısı natamamdır");
  return payload;
}

async function loadInventory() {
  const { data, meta } = await readPage(1);
  if (meta.total > 300 || !Number.isSafeInteger(meta.last_page) || meta.last_page > 5) return null;
  const rest = await Promise.all(Array.from({ length: Math.max(0, meta.last_page - 1) }, (_, i) => readPage(i + 2)));
  const rows = [...data, ...rest.flatMap(page => page.data)];
  if (rows.length !== meta.total || new Set(rows.map(row => row.id)).size !== meta.total) return null;
  return rows.filter(row => (!row.status || row.status === "active") && row.title && row.id_slug);
}

let pending: ReturnType<typeof loadInventory> | undefined;
export function publicInventory() {
  pending ??= loadInventory().catch(() => null).finally(() => { pending = undefined; });
  return pending;
}

export async function searchPublicInventory(term: string, filters: SearchFilters) {
  if (!term.trim() || Object.keys(filters.attrs ?? {}).length || Object.keys(filters.ranges ?? {}).length) return null;
  const rows = await publicInventory();
  if (!rows) return null;
  const category = Number(filters.categoryId);
  const allowed = new Set([category]);
  if (category) {
    const root = (await getListingCatalog()).find(item => item.id === category);
    root?.children.forEach(child => allowed.add(child.id));
  }
  const matches = rows.flatMap(row => {
    if (category && !allowed.has(Number(row.category_id ?? row.category?.id))) return [];
    if ((filters.priceFrom || filters.priceTo) && (row.price == null || !Number.isFinite(Number(row.price))
      || Number(row.price) < Number(filters.priceFrom ?? 0) || Number(row.price) > Number(filters.priceTo ?? Infinity))) return [];
    const score = searchScore({ title: row.title, description: row.description, category: row.category?.title,
      business: row.ownership?.title ? { name: row.ownership.title } : undefined }, term);
    return score ? [{ row, score }] : [];
  });
  matches.sort((a, b) => {
    if (filters.sortBy === "cheap") return Number(a.row.price) - Number(b.row.price);
    if (filters.sortBy === "expensive") return Number(b.row.price) - Number(a.row.price);
    if (filters.sortBy === "oldest" || filters.sortBy === "newest") {
      return (a.row.started_at ?? "").localeCompare(b.row.started_at ?? "") * (filters.sortBy === "oldest" ? 1 : -1);
    }
    return b.score - a.score;
  });
  return matches.map(({ row }) => row);
}
