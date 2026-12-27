import { sumListingViews, validCount } from "./profile-metrics-counts";
import type { PortfolioFields } from "./portfolio";
import type { Schedule } from "./business-schedule";
import { AXTAR_API_BASE_URL } from "@/features/axtar-api";
import { normalizeCatalogTitle } from "@/features/listings/catalog-title";
import { toListings, type ListingProduct } from "@/features/listings/api";
import { courseGroups } from "./course-groups";
import { businessShowcase, hasEnded } from "./business-showcase";
import { filterBusinessInventory, type BusinessFilters, type LocalOffer } from "./business-inventory";
import type { ProfileTrustFields } from "./profile-trust";
import type { BusinessPage } from "./business-page-data";
export { getOwnershipById, getOwnershipBySlug, getOwnershipBySubdomain, businessPublicHref } from "./public-ownership";
export type Ownership = ProfileTrustFields & PortfolioFields & {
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
  /** The public api hides mobile_number: "Nömrəni göstər" asks contacts/reveal; these only say there is one */
  has_phone?: boolean;
  phone_mask?: string | null;
  /** Social accounts / WhatsApp the business has; the api hides their values until "göstər" (contacts/reveal) */
  contact_channels?: string[];
  subdomain?: string | null;
  /** Public address on the site: /own/{slug} */
  slug?: string | null;
  /** {subdomain}.axtar.az, only while the active package gives the subdomain */
  url?: string | null;
  /** Where the business opens: `url`, otherwise https://axtar.az/own/{slug} */
  public_url?: string | null;
  /** Own site of the business (`url` is its subdomain storefront) */
  website?: string | null;
  email?: string | null;
  /** WhatsApp number, digits with the country code */
  whatsapp?: string | null;
  template?: string | null;
  category_id?: number | null;
  /** Approved activity IDs in primary-first order, when provided by the directory. */
  activity_areas?: (number | string)[] | null;
  category?: { id: number; title: string } | null;
  active_menu_links?: string[];
  work_days?: string[];
  work_schedule?: Schedule | null;
  city?: { verified?: boolean; id?: number; title?: string | null } | null;
  delivery_available?: boolean | null;
  credit_available?: boolean | null;
  has_active_discount?: boolean | null;
  showcase_product_ids?: number[];
  subway_id?: number | null;
  public_team?: unknown;
  subway?: { id: number; title: string; latitude: number; longitude: number; verified: boolean } | null;
  additional_phones?: { number: string; purpose: "sales" | "support"; verified: boolean; public: boolean }[] | null;
  response_stats?: { sufficient: boolean; median_minutes: number } | null;
  work_day_names?: string[];
  socials?: Record<string, string | null>;
  main_image?: string | null;
  main_image_full?: string | null;
  cover_image?: string | null;
  cover_image_full?: string | null;
  images?: string[];
  images_full?: string[];
  profile_views?: number | null;
  products_views_sum?: number | null;
  products_count?: number;
  package?: { id: number | null; title: string | null; status: string | null; ends_at: string | null } | null;
  /** Stored paths of the pictures, sent only to the owner: the edit form sends the kept ones back */
  main_image_file?: string | null;
  cover_image_file?: string | null;
  image_files?: string[];
  updated_at?: string | null;
  /** Sections of the package, reviews and page settings (module OwnershipPage of the API) */
  page?: BusinessPage | null;
  /** Own level of the business, bought apart from the package: chosen = shown on the home page */
  chosen?: { active: boolean; ends_at: string | null } | null;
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

async function loadPublicInventory(id: number) {
  // This endpoint does not reliably filter by title, type or category. Reuse the same
  // cached inventory for every combination, and only enrich the visible page.
  const loadPage = (page: number) =>
    getOwnershipCollection<ListingProduct & { view_count?: number | null }>(`${OWNERSHIPS_API_URL}/${id}/products?page=${page}&per_page=60`);
  const first = await loadPage(1);
  const products = [...first.data];
  const last = first.meta?.last_page ?? 1;
  let expected = first.meta?.total;
  for (let start = 2; start <= last; start += 4) {
    const count = Math.min(4, last - start + 1);
    const pages = await Promise.all(Array.from({ length: count }, (_, offset) => loadPage(start + offset)));
    for (const result of pages) {
      if (result.meta?.total !== expected || result.meta?.last_page !== last) expected = undefined;
      products.push(...result.data);
    }
  }
  return { products, listingViews: sumListingViews(id, products, expected) };
}

// Profiles without a listing tab still need a count. Only the number goes to the client.
export async function getOwnershipListingViews(business: Pick<Ownership, "id" | "products_count" | "products_views_sum">) {
  const aggregate = validCount(business.products_views_sum);
  if (aggregate !== null) return aggregate;
  if (business.products_count === 0) return 0;
  const { listingViews } = await loadPublicInventory(business.id);
  return listingViews;
}

export async function getOwnershipOffers(id: number, filters: BusinessFilters, order?: number[], local: LocalOffer[] = []) {
  const { products, listingViews } = await loadPublicInventory(id);
  // The listing is the only supported address for a new chat. Never infer a recipient
  // from an ownership ID or expose another seller's product in the contact picker.
  const now = Date.now();
  const active = [...new Map(products.filter(item =>
    Number.isSafeInteger(item.id) && item.id > 0 && (!item.status || item.status === "active") &&
    Number(item.ownership_id ?? item.ownership?.id) === id &&
    (item.ownership?.id == null || Number(item.ownership.id) === id)
  ).map(item => [item.id, item])).values()]
    .map(item => hasEnded(item, now) ? { ...item, price_before: null } : item);
  const contacts = active.flatMap(item => Number.isSafeInteger(item.id) && item.id > 0 && item.id_slug
    ? [{ id: item.id, ownerId: id, slug: item.id_slug, title: item.title, image: item.image, price: item.price }]
    : []);
  const { inventory, discounts } = businessShowcase(active, order, now);
  const { items, ...summary } = filterBusinessInventory([...local, ...inventory], filters);
  // The catalog and the home page share normalized cards, including order and campaign dates.
  const listings = await toListings(inventory);
  const catalog = inventory.map((item, index) => {
    const card = listings[index];
    return item.discount_ends_at ? { ...card, campaignEnd: Date.parse(item.discount_ends_at) } : card;
  });
  const byId = new Map(catalog.map(item => [item.id, item]));
  const cards = (rows: (ListingProduct | LocalOffer)[]) => rows.flatMap(item =>
    "card" in item ? [item.card] : byId.get(String(item.id)) ?? []);
  return {
    ...summary, listingViews, items: cards(items), contacts, discounts: cards(discounts),
    catalog: [...local.map(item => item.card), ...catalog],
    groups: courseGroups(contacts, summary.courses), asOf: now,
  };
}

export async function getOfferCategories() {
  const { data } = await getOwnershipCollection<OfferCategory>(`${AXTAR_API_BASE_URL}categories`);
  return data
    .filter(category => Number.isSafeInteger(category.id) && typeof category.title === "string")
    .map(category => ({
      id: category.id,
      title: normalizeCatalogTitle(category.title),
      productCategoryIds: descendantIds(category),
    }))
    .sort((a, b) => a.id - b.id);
}
