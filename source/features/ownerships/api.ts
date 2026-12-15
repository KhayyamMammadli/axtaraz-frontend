import { AXTAR_API_BASE_URL } from "@/features/axtar-api";
import { toListings, type ListingProduct } from "@/features/listings/api";
import { filterBusinessInventory, type BusinessFilters } from "./business-inventory";
export { getOwnershipById } from "./public-ownership";
export type Ownership = {
  id: number;
  status: string;
  level: string;
  recommended: number | boolean;
  title: string;
  address?: string | null;
  latitude?: number | string | null;
  longitude?: number | string | null;
  lat?: number | string | null;
  lng?: number | string | null;
  slogan?: string | null;
  description?: string | null;
  mobile_number?: string | null;
  subdomain?: string | null;
  url?: string | null;
  template?: string | null;
  category_id?: number | null;
  category?: { id: number; title: string } | null;
  active_menu_links?: string[];
  work_days?: string[];
  work_day_names?: string[];
  socials?: Record<string, string | null>;
  main_image?: string | null;
  main_image_full?: string | null;
  cover_image?: string | null;
  cover_image_full?: string | null;
  images?: string[];
  images_full?: string[];
  products_count?: number;
  package?: { id: number | null; title: string | null; status: string | null; ends_at: string | null } | null;
  created_at?: string;
};

const OWNERSHIPS_API_URL = `${AXTAR_API_BASE_URL}ownerships`;

export async function getOwnerships(): Promise<Ownership[]> {
  function loadPage(page: number) {
    const url = page === 1 ? OWNERSHIPS_API_URL : `${OWNERSHIPS_API_URL}?page=${page}`;
    return getOwnershipCollection<Ownership>(url);
  }

  try {
    const first = await loadPage(1);
    const businesses = [...first.data];
    const lastPage = first.meta?.last_page ?? 1;
    for (let start = 2; start <= lastPage; start += 4) {
      const count = Math.min(4, lastPage - start + 1);
      const pages = await Promise.all(Array.from({ length: count }, (_, index) => loadPage(start + index)));
      for (const page of pages) businesses.push(...page.data);
    }
    return Array.from(new Map(businesses.map(business => [business.id, business])).values());
  } catch (error) {
    console.error("Could not load Axtar.az ownerships:", error);
    return [];
  }
}

async function getOwnershipCollection<T>(url: string | URL) {
  const response = await fetch(url, {
    headers: { Accept: "application/json" },
    next: { revalidate: 60 },
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw new Error("Biznes bölməsi yüklənmədi.");
  const payload = await response.json();
  if (payload.success === false || !Array.isArray(payload.data)) throw new Error("Biznes bölməsinin API cavabı düzgün deyil.");
  return payload as { data: T[]; meta?: { total: number; last_page: number; per_page: number } };
}

type OfferCategory = { id: number; title: string; children?: OfferCategory[] };

function descendantIds(category: OfferCategory): number[] {
  return [category.id, ...(category.children ?? []).flatMap(descendantIds)];
}

export async function getOwnershipOffers(id: number, filters: BusinessFilters) {
  // This endpoint does not reliably filter by title, type or category. Reuse the same
  // cached inventory for every combination, and only enrich the visible page.
  const loadPage = (page: number) =>
    getOwnershipCollection<ListingProduct>(`${OWNERSHIPS_API_URL}/${id}/products?page=${page}&per_page=60`);
  const first = await loadPage(1);
  const products = [...first.data];
  const last = first.meta?.last_page ?? 1;
  for (let start = 2; start <= last; start += 4) {
    const count = Math.min(4, last - start + 1);
    const pages = await Promise.all(Array.from({ length: count }, (_, offset) => loadPage(start + offset)));
    for (const result of pages) products.push(...result.data);
  }
  const { items, ...summary } = filterBusinessInventory(products, filters);
  return { ...summary, items: await toListings(items) };
}

export async function getOfferCategories() {
  const { data } = await getOwnershipCollection<OfferCategory>(`${AXTAR_API_BASE_URL}categories`);
  return data
    .filter(category => Number.isSafeInteger(category.id) && typeof category.title === "string")
    .map(category => ({
      id: category.id,
      title: category.id === 2 && category.title === "Elektroika" ? "Elektronika" : category.title,
      productCategoryIds: descendantIds(category),
    }))
    .sort((a, b) => a.id - b.id);
}
