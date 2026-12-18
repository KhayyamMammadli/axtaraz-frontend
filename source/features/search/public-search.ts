import { publicNumber } from "./public-number";
import { completeInventory } from "./complete-inventory";
import { listingPriceAmount } from "@/features/listings/listing-facts";
import { comparePrices, priceMatchesRange } from "./price-range";
import { categoryScopeIds } from "@/features/listings/catalog-tree";
import { AXTAR_API_BASE_URL } from "@/features/axtar-api";
import type { ListingProduct } from "@/features/listings/api";
import { getListingCatalog } from "@/features/listings/catalog-api";
import type { SearchFilters } from "./api";
import { cache } from "react";
import { parseAdType } from "@/features/listings/ad-types";
import { listingScorer } from "./search-relevance";

type Product = ListingProduct & { category?: { id: number; title: string } };
type Page = { success: boolean; data: Product[]; meta: { total: number; last_page: number } };
const pageSize = 60;

// Never cache cookies or private user results. Only a complete public feed is authoritative.
async function readPage(page: number, signal: AbortSignal) {
  const response = await fetch(`${AXTAR_API_BASE_URL}listings/products?per_page=${pageSize}&page=${page}`, {
    headers: { Accept: "application/json" }, next: { revalidate: 30 }, signal,
  });
  if (!response.ok) throw new Error("Elan siyahısı yüklənmədi");
  const payload: Page = await response.json();
  if (!payload.success || !Array.isArray(payload.data) || !Number.isSafeInteger(payload.meta?.total)) throw new Error("Elan siyahısı natamamdır");
  return payload;
}

async function loadInventory() {
  const rows = await completeInventory(async page => {
    const { data, meta } = await readPage(page, AbortSignal.timeout(3500));
    return { items: data, total: meta.total, lastPage: meta.last_page };
  }, pageSize);
  if (!rows) return null;
  return rows.filter(row => (!row.status || row.status === "active") && row.title && row.id_slug);
}

let pending: ReturnType<typeof loadInventory> | undefined;
export const publicInventory = cache(() => {
  pending ??= loadInventory().catch(() => null).finally(() => { pending = undefined; });
  return pending;
});

export const searchPublicInventory = cache(async (term: string, filters: SearchFilters) => {
  if (!term.trim() || Object.keys(filters.attrs ?? {}).length || Object.keys(filters.ranges ?? {}).length) return null;
  const category = Number(filters.categoryId);
  const [rows, catalog] = await Promise.all([publicInventory(), category ? getListingCatalog() : []]);
  if (!rows) return null;
  const scoreListing = listingScorer(term);
  const allowed = categoryScopeIds(catalog, category);
  const matches = rows.flatMap(row => {
    if (category && !allowed.has(Number(row.category_id ?? row.category?.id))) return [];
    const amount = listingPriceAmount(row, filters.categoryId);
    if (!priceMatchesRange(amount, filters)) return [];
    const score = scoreListing({ categoryId: row.category_id ?? row.category?.id, mobileNumber: publicNumber(row),
      adType: parseAdType(row.ad_type), title: row.title, description: row.description, category: row.category?.title,
      business: row.ownership?.title ? { name: row.ownership.title } : undefined });
    return score ? [{ row, score, amount }] : [];
  });
  matches.sort((a, b) => {
    if (filters.sortBy === "cheap" || filters.sortBy === "expensive") return comparePrices(a.amount, b.amount, filters.sortBy);
    if (filters.sortBy === "oldest" || filters.sortBy === "newest") {
      return (a.row.started_at ?? "").localeCompare(b.row.started_at ?? "") * (filters.sortBy === "oldest" ? 1 : -1);
    }
    return b.score - a.score;
  });
  return matches.map(({ row }) => row);
});
